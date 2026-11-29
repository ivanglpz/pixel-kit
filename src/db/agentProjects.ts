import { Types } from "mongoose";
import { loadProjectJson } from "@/editor/document";
import type { DocumentState } from "@/editor/agent";
import { escapeRegExp } from "@/utils/regex";
import type { AllowedProjectAccess } from "./projectAccess";
import { withResolvedData } from "./projectDocument";
import { Project, type ProjectStorage } from "./schemas/projects";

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
  const resolved = await withResolvedData(project);
  const loaded = loadProjectJson(resolved.data);
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason };
  }
  return {
    kind: "loaded",
    doc: loaded.doc,
    rev: resolved.rev,
    name: project.name,
  };
}
