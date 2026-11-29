import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { loadProjectJson } from "@/editor/document";
import {
  planAgentEditFrom,
  type Command,
  type DocumentState,
  type ProjectChanges,
  type RejectReason,
} from "@/editor/agent";
import { syncDocumentVariables } from "@/editor/variables";
import { escapeRegExp } from "@/utils/regex";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import type { AllowedProjectAccess } from "./projectAccess";
import { applyProjectChanges, withResolvedData } from "./projectDocument";
import { Project, type ProjectStorage } from "./schemas/projects";
import { loadVariableIndex } from "./variables";

export interface AgentProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
  readonly rev: number;
}

export interface AgentProjectPage {
  readonly projects: readonly AgentProjectSummary[];
  readonly nextCursor: string | null;
}

export interface AgentProjectQuery {
  readonly organizationId: string;
  readonly query: string | null;
  readonly limit: number;
  readonly cursor: string | null;
}

export type AgentDocument =
  | {
      readonly kind: "loaded";
      readonly doc: DocumentState;
      readonly saved: DocumentState;
      readonly rev: number;
      readonly name: string;
    }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable"; readonly reason: string };

interface StoredProjectSummary {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly updatedAt: Date;
  readonly rev?: number;
}

interface StoredProjectSource {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
  readonly rev?: number;
}

const CURSOR_PATTERN = /^\d+$/;

function readOffset(cursor: string | null): number {
  return cursor !== null && CURSOR_PATTERN.test(cursor) ? Number(cursor) : 0;
}

function toProjectSummary(project: StoredProjectSummary): AgentProjectSummary {
  return {
    id: project._id.toString(),
    name: project.name,
    updatedAt: project.updatedAt.toISOString(),
    rev: typeof project.rev === "number" ? project.rev : 0,
  };
}

export async function listOrganizationProjects(
  input: AgentProjectQuery,
): Promise<AgentProjectPage> {
  const offset = readOffset(input.cursor);
  const projects = await Project.find({
    organization: new Types.ObjectId(input.organizationId),
    ...(input.query === null
      ? {}
      : { name: { $regex: escapeRegExp(input.query), $options: "i" } }),
  })
    .select("name updatedAt rev")
    .sort({ updatedAt: -1, _id: -1 })
    .skip(offset)
    .limit(input.limit + 1)
    .lean<StoredProjectSummary[]>();
  const hasMore = projects.length > input.limit;
  return {
    projects: projects.slice(0, input.limit).map(toProjectSummary),
    nextCursor: hasMore ? String(offset + input.limit) : null,
  };
}

export async function loadAgentDocument(
  access: AllowedProjectAccess,
): Promise<AgentDocument> {
  const project = await Project.findById(access.projectId)
    .select("name storage currentPageId rev")
    .lean<StoredProjectSource>();
  if (project === null) return { kind: "not-found" };
  const [resolved, variables] = await Promise.all([
    withResolvedData(project, NO_SERVER_TIMING),
    loadVariableIndex(access.organizationId),
  ]);
  const loaded = loadProjectJson(resolved.data);
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason };
  }
  const saved = { ...loaded.doc, variables };
  return {
    kind: "loaded",
    doc: syncDocumentVariables(saved).doc,
    saved,
    rev: resolved.rev,
    name: project.name,
  };
}

export type AgentBuild<Value, Failure> =
  | {
      readonly kind: "commands";
      readonly commands: readonly Command[];
      readonly value: Value;
    }
  | { readonly kind: "failed"; readonly failure: Failure };

export type AgentCommit<Value, Failure> =
  | {
      readonly kind: "committed";
      readonly rev: number;
      readonly value: Value;
      readonly changedCount: number;
    }
  | { readonly kind: "failed"; readonly failure: Failure }
  | {
      readonly kind: "rejected";
      readonly index: number;
      readonly reason: RejectReason;
    }
  | { readonly kind: "too-large"; readonly opCount: number }
  | { readonly kind: "conflict"; readonly rev: number }
  | { readonly kind: "forbidden" }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable"; readonly reason: string };

const COMMIT_ATTEMPTS = 2;

function computeChangeId(changes: Omit<ProjectChanges, "changeId">): string {
  return createHash("sha256").update(JSON.stringify(changes)).digest("hex");
}

async function attemptAgentEdit<Value, Failure>(
  access: AllowedProjectAccess,
  build: (doc: DocumentState) => AgentBuild<Value, Failure>,
  expectedRev: number | null,
  attemptsLeft: number,
): Promise<AgentCommit<Value, Failure>> {
  const loaded = await loadAgentDocument(access);
  if (loaded.kind !== "loaded") return loaded;
  if (expectedRev !== null && expectedRev !== loaded.rev) {
    return { kind: "conflict", rev: loaded.rev };
  }

  const built = build(loaded.doc);
  if (built.kind === "failed") return built;
  const plan = planAgentEditFrom(loaded.saved, loaded.doc, built.commands);
  if (plan.kind !== "planned") return plan;
  if (
    plan.ops.length === 0 &&
    plan.currentPageId === loaded.saved.currentPageId
  ) {
    return {
      kind: "committed",
      rev: loaded.rev,
      value: built.value,
      changedCount: 0,
    };
  }

  const pending = {
    baseRev: loaded.rev,
    currentPageId: plan.currentPageId,
    ops: plan.ops,
  };
  const result = await applyProjectChanges(access.projectId, {
    ...pending,
    changeId: computeChangeId(pending),
  });
  switch (result.kind) {
    case "applied":
      return {
        kind: "committed",
        rev: result.saved.rev,
        value: built.value,
        changedCount: plan.changed.length,
      };
    case "conflict":
      return expectedRev === null && attemptsLeft > 1
        ? attemptAgentEdit(access, build, expectedRev, attemptsLeft - 1)
        : result;
    case "not-found":
    case "unreadable":
      return result;
  }
}

export async function commitAgentEdit<Value, Failure>(
  access: AllowedProjectAccess,
  build: (doc: DocumentState) => AgentBuild<Value, Failure>,
  expectedRev: number | null,
): Promise<AgentCommit<Value, Failure>> {
  if (!access.canEdit) return { kind: "forbidden" };
  return attemptAgentEdit(access, build, expectedRev, COMMIT_ATTEMPTS);
}

export type AgentRename = "renamed" | "forbidden" | "not-found";

export async function renameAgentProject(
  access: AllowedProjectAccess,
  name: string,
): Promise<AgentRename> {
  if (!access.canEdit) return "forbidden";
  const updated = await Project.findOneAndUpdate(
    { _id: new Types.ObjectId(access.projectId) },
    { name },
    { new: true, projection: { _id: 1 } },
  ).lean();
  return updated === null ? "not-found" : "renamed";
}
