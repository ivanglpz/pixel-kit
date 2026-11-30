import type { ClientSession } from "mongoose";
import {
  CURRENT_SCHEMA_VERSION,
  documentToRows,
  rowsToDocumentState,
  type DocumentState,
  type ProjectChanges,
  type ProjectOp,
  type ProjectRows,
} from "@/editor/document";
import type { ServerTiming } from "@/utils/server-timing";
import { mongoRepositories } from "./adapters/mongo/database";
import { getDatabase } from "./ports/database";
import type { ProjectRecord, ProjectStorage } from "./ports/records";
import type { Repositories } from "./ports/repositories";
import type { IProjectSaved } from "./schemas/types";

export interface ProjectDataSource {
  readonly _id: unknown;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
}

export type DocumentSource = Pick<
  ProjectRecord,
  "id" | "storage" | "currentPageId"
>;

const NOT_NODES_STORAGE = "not-nodes-storage";

interface UnreadableProject {
  readonly kind: "unreadable";
  readonly reason: string;
}

const UNREADABLE_PROJECT: UnreadableProject = {
  kind: "unreadable",
  reason: NOT_NODES_STORAGE,
};

export type DocumentStateRead =
  | { readonly kind: "ok"; readonly doc: DocumentState }
  | UnreadableProject;

export type ApplyResult =
  | { readonly kind: "applied"; readonly saved: IProjectSaved }
  | { readonly kind: "conflict"; readonly rev: number }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable"; readonly reason: string };

export function resolveStoredRev(source: { readonly rev?: number }): number {
  // eslint-disable-next-line no-restricted-syntax -- documents saved before `rev` existed have no field, and 0 is their real revision
  return source.rev ?? 0;
}

export async function readDocumentState(
  source: DocumentSource,
  timing: ServerTiming,
): Promise<DocumentStateRead> {
  if (source.storage !== "nodes") return UNREADABLE_PROJECT;
  const db = await getDatabase();
  const rows = await timing.measure("rows", () =>
    db.documents.readRows(source.id, { pageId: null }),
  );
  return {
    kind: "ok",
    doc: rowsToDocumentState(rows, source.currentPageId),
  };
}

export function readProjectDocumentState(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<DocumentStateRead> {
  return readDocumentState(
    {
      id: String(project._id),
      storage: project.storage === "nodes" ? "nodes" : "legacy",
      currentPageId: project.currentPageId ?? null,
    },
    timing,
  );
}

function toRowOps(rows: ProjectRows): readonly ProjectOp[] {
  return [
    ...rows.pages.map((page): ProjectOp => ({ kind: "upsertPage", page })),
    ...rows.nodes.map((node): ProjectOp => ({ kind: "upsertNode", node })),
  ];
}

export async function writeDocument(
  tx: Repositories,
  projectId: string,
  doc: DocumentState,
): Promise<void> {
  await tx.documents.applyOps(projectId, toRowOps(documentToRows(doc)));
  await tx.projects.markNodesStorage(projectId, {
    currentPageId: doc.currentPageId,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });
}

export async function writeDocumentRows(
  projectId: unknown,
  doc: DocumentState,
  session: ClientSession,
): Promise<void> {
  await writeDocument(mongoRepositories(session), String(projectId), doc);
}

function isRepeatedChange(
  source: ProjectRecord,
  changes: ProjectChanges,
): boolean {
  return (
    source.lastChangeId === changes.changeId &&
    source.rev === changes.baseRev + 1
  );
}

function toSaved(
  id: string,
  rev: number,
  updatedAt: Date | null,
): IProjectSaved {
  if (updatedAt === null) {
    throw new Error(`Project ${id} has no updatedAt`);
  }
  return { _id: id, updatedAt: updatedAt.toISOString(), rev };
}

async function applyNodesChanges(
  tx: Repositories,
  source: ProjectRecord,
  changes: ProjectChanges,
): Promise<ApplyResult> {
  if (source.storage !== "nodes") return UNREADABLE_PROJECT;

  const result = await tx.projects.commitRev(
    source.id,
    changes.baseRev,
    changes.changeId,
    changes.currentPageId,
  );
  if (result.kind === "conflict") return result;
  await tx.documents.applyOps(source.id, changes.ops);
  return {
    kind: "applied",
    saved: toSaved(source.id, result.rev, result.updatedAt),
  };
}

export async function applyProjectChanges(
  projectId: string,
  changes: ProjectChanges,
): Promise<ApplyResult> {
  const db = await getDatabase();
  return db.transaction(async (tx): Promise<ApplyResult> => {
    const source = await tx.projects.findById(projectId);
    if (source === null) return { kind: "not-found" };

    if (isRepeatedChange(source, changes)) {
      return {
        kind: "applied",
        saved: toSaved(source.id, source.rev, source.updatedAt),
      };
    }

    return applyNodesChanges(tx, source, changes);
  });
}

export async function deleteProjectDocuments(
  projectIds: readonly unknown[],
  session: ClientSession,
): Promise<void> {
  await mongoRepositories(session).documents.deleteForProjects(
    projectIds.map(String),
  );
}
