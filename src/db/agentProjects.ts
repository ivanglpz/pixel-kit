import { createHash } from "node:crypto";
import {
  buildAgentEdit,
  planAgentEditFrom,
  type AgentEditCapture,
  type Command,
  type DocumentState,
  type ProjectChanges,
  type RejectReason,
} from "@/editor/agent";
import { syncDocumentVariables } from "@/editor/variables";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { getDatabase } from "./ports/database";
import { NO_DETAILS_PATCH, type ProjectRecord } from "./ports/records";
import type { AllowedProjectAccess } from "./projectAccess";
import { applyProjectChanges, readDocumentState } from "./projectDocument";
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

const CURSOR_PATTERN = /^\d+$/;

function readOffset(cursor: string | null): number {
  return cursor !== null && CURSOR_PATTERN.test(cursor) ? Number(cursor) : 0;
}

function toProjectSummary(project: ProjectRecord): AgentProjectSummary {
  if (project.updatedAt === null) {
    throw new Error(`Project ${project.id} has no updatedAt`);
  }
  return {
    id: project.id,
    name: project.name,
    updatedAt: project.updatedAt.toISOString(),
    rev: project.rev,
  };
}

export async function listOrganizationProjects(
  input: AgentProjectQuery,
): Promise<AgentProjectPage> {
  const offset = readOffset(input.cursor);
  const db = await getDatabase();
  const projects = await db.projects.listByOrganization(input.organizationId, {
    nameContains: input.query,
    limit: input.limit + 1,
    offset,
  });
  const hasMore = projects.length > input.limit;
  return {
    projects: projects.slice(0, input.limit).map(toProjectSummary),
    nextCursor: hasMore ? String(offset + input.limit) : null,
  };
}

export async function loadAgentDocument(
  access: AllowedProjectAccess,
): Promise<AgentDocument> {
  const db = await getDatabase();
  const project = await db.projects.findById(access.projectId);
  if (project === null) return { kind: "not-found" };
  const [loaded, variables] = await Promise.all([
    readDocumentState(project, NO_SERVER_TIMING),
    loadVariableIndex(access.organizationId),
  ]);
  if (loaded.kind === "unreadable") return loaded;
  const saved = { ...loaded.doc, variables };
  return {
    kind: "loaded",
    doc: syncDocumentVariables(saved).doc,
    saved,
    rev: project.rev,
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
      readonly fromRev: number;
      readonly value: Value;
      readonly changedCount: number;
      readonly edit: AgentEditCapture | null;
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

type LoadedAgentDocument = Extract<AgentDocument, { kind: "loaded" }>;

type PlannedAgentEdit = Extract<
  ReturnType<typeof planAgentEditFrom>,
  { kind: "planned" }
>;

function isUnchanged(
  loaded: LoadedAgentDocument,
  plan: PlannedAgentEdit,
): boolean {
  return (
    plan.ops.length === 0 && plan.currentPageId === loaded.saved.currentPageId
  );
}

async function commitPlan<Value, Failure>(
  access: AllowedProjectAccess,
  loaded: LoadedAgentDocument,
  plan: PlannedAgentEdit,
  value: Value,
  retry: (() => Promise<AgentCommit<Value, Failure>>) | null,
): Promise<AgentCommit<Value, Failure>> {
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
        fromRev: loaded.rev,
        value,
        changedCount: plan.changed.length,
        edit: buildAgentEdit(loaded.saved, plan.ops),
      };
    case "conflict":
      return retry === null ? result : retry();
    case "not-found":
    case "unreadable":
      return result;
  }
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
  if (isUnchanged(loaded, plan)) {
    return {
      kind: "committed",
      rev: loaded.rev,
      fromRev: loaded.rev,
      value: built.value,
      changedCount: 0,
      edit: null,
    };
  }
  const canRetry = expectedRev === null && attemptsLeft > 1;
  return commitPlan(
    access,
    loaded,
    plan,
    built.value,
    canRetry
      ? () => attemptAgentEdit(access, build, expectedRev, attemptsLeft - 1)
      : null,
  );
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

export type AgentPromptSave = "saved" | "forbidden" | "not-found";

export async function setAgentProjectPrompt(
  access: AllowedProjectAccess,
  prompt: string,
): Promise<AgentPromptSave> {
  if (!access.canEdit) return "forbidden";
  const db = await getDatabase();
  const updated = await db.projects.updateDetails(access.projectId, {
    ...NO_DETAILS_PATCH,
    prompt,
  });
  return updated === null ? "not-found" : "saved";
}

export async function renameAgentProject(
  access: AllowedProjectAccess,
  name: string,
): Promise<AgentRename> {
  if (!access.canEdit) return "forbidden";
  const db = await getDatabase();
  const updated = await db.projects.rename(access.projectId, name);
  return updated === null ? "not-found" : "renamed";
}
