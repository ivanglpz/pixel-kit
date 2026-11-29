import mongoose, {
  type AnyBulkWriteOperation,
  type ClientSession,
} from "mongoose";
import {
  chunk,
  CURRENT_SCHEMA_VERSION,
  documentToRows,
  parseNodeRow,
  parsePageRow,
  rowsToDocumentState,
  serializeProjectJson,
  type DocumentState,
  type NodeRow,
  type PageRow,
  type ProjectChanges,
  type ProjectOp,
  type ProjectRows,
  type RowsRead,
} from "@/editor/document";
import { Node } from "./schemas/nodes";
import { Page } from "./schemas/pages";
import { Project, type ProjectStorage } from "./schemas/projects";
import type { IProjectSaved } from "./schemas/types";
import type { ServerTiming } from "@/utils/server-timing";

const WRITE_CHUNK_SIZE = 1000;

export const ROW_PROJECTION = { _id: 0, projectId: 0 } as const;

export interface ProjectDataSource {
  readonly _id: unknown;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
}

const NOT_NODES_STORAGE = "not-nodes-storage";

interface UnreadableProject {
  readonly kind: "unreadable";
  readonly reason: string;
}

const UNREADABLE_PROJECT: UnreadableProject = {
  kind: "unreadable",
  reason: NOT_NODES_STORAGE,
};

export type ResolvedDataRead<Project> =
  | {
      readonly kind: "ok";
      readonly project: Project & { data: string; rev: number };
    }
  | UnreadableProject;

export type DocumentStateRead =
  | { readonly kind: "ok"; readonly doc: DocumentState }
  | UnreadableProject;

export type ApplyResult =
  | { readonly kind: "applied"; readonly saved: IProjectSaved }
  | { readonly kind: "conflict"; readonly rev: number }
  | { readonly kind: "not-found" }
  | { readonly kind: "unreadable"; readonly reason: string };

export function keepParsed<Row>(
  raws: readonly unknown[],
  parse: (raw: unknown) => Row | null,
  label: string,
): readonly Row[] {
  const rows = raws.flatMap((raw) => {
    const row = parse(raw);
    return row === null ? [] : [row];
  });
  const droppedCount = raws.length - rows.length;
  if (droppedCount > 0) {
    console.error(`Dropped ${droppedCount} unreadable ${label} rows`);
  }
  return rows;
}

async function readNodeRows(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<ProjectRows> {
  const [rawPages, rawNodes] = await timing.measure("rows", () =>
    Promise.all([
      Page.find({ projectId: project._id }, ROW_PROJECTION).lean(),
      Node.find({ projectId: project._id }, ROW_PROJECTION).lean(),
    ]),
  );
  return timing.measure("parse", () => ({
    pages: keepParsed(rawPages, parsePageRow, "page"),
    nodes: keepParsed(rawNodes, parseNodeRow, "node"),
  }));
}

function isNodesProject(project: ProjectDataSource): boolean {
  return project.storage === "nodes";
}

export function resolveStoredRev(source: { readonly rev?: number }): number {
  // eslint-disable-next-line no-restricted-syntax -- documents saved before `rev` existed have no field, and 0 is their real revision
  return source.rev ?? 0;
}

export async function withResolvedData<
  Project extends ProjectDataSource & { readonly rev?: number },
>(project: Project, timing: ServerTiming): Promise<ResolvedDataRead<Project>> {
  if (!isNodesProject(project)) return UNREADABLE_PROJECT;
  const rows = await readNodeRows(project, timing);
  const data = await timing.measure("build", () =>
    serializeProjectJson(
      rowsToDocumentState(rows, project.currentPageId ?? null),
    ),
  );
  return {
    kind: "ok",
    project: { ...project, data, rev: resolveStoredRev(project) },
  };
}

export async function readProjectRows(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<RowsRead> {
  if (!isNodesProject(project)) return UNREADABLE_PROJECT;
  return {
    kind: "ok",
    rows: await readNodeRows(project, timing),
    currentPageId: project.currentPageId ?? null,
    droppedCount: 0,
  };
}

export async function readProjectDocumentState(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<DocumentStateRead> {
  if (!isNodesProject(project)) return UNREADABLE_PROJECT;
  const rows = await readNodeRows(project, timing);
  return {
    kind: "ok",
    doc: rowsToDocumentState(rows, project.currentPageId ?? null),
  };
}

function pageFilter(projectId: unknown, pageId: string) {
  return { projectId, pageId };
}

function toPageWrites(
  projectId: unknown,
  ops: readonly ProjectOp[],
): readonly AnyBulkWriteOperation[] {
  return ops.flatMap((op): readonly AnyBulkWriteOperation[] => {
    if (op.kind === "upsertPage") {
      return [pageReplace(projectId, op.page)];
    }
    if (op.kind === "deletePage") {
      return [{ deleteOne: { filter: pageFilter(projectId, op.pageId) } }];
    }
    return [];
  });
}

function toNodeWrites(
  projectId: unknown,
  ops: readonly ProjectOp[],
): readonly AnyBulkWriteOperation[] {
  return ops.flatMap((op): readonly AnyBulkWriteOperation[] => {
    if (op.kind === "upsertNode") return [nodeReplace(projectId, op.node)];
    if (op.kind === "deleteNode") {
      return [
        {
          deleteOne: {
            filter: { ...pageFilter(projectId, op.pageId), nodeId: op.nodeId },
          },
        },
      ];
    }
    if (op.kind === "deletePage") {
      return [{ deleteMany: { filter: pageFilter(projectId, op.pageId) } }];
    }
    return [];
  });
}

function pageReplace(projectId: unknown, page: PageRow): AnyBulkWriteOperation {
  return {
    replaceOne: {
      filter: pageFilter(projectId, page.pageId),
      replacement: { projectId, ...page },
      upsert: true,
    },
  };
}

function nodeReplace(projectId: unknown, node: NodeRow): AnyBulkWriteOperation {
  return {
    replaceOne: {
      filter: { projectId, nodeId: node.nodeId },
      replacement: { projectId, ...node },
      upsert: true,
    },
  };
}

async function writeInChunks(
  model: typeof Node,
  writes: readonly AnyBulkWriteOperation[],
  session: ClientSession,
): Promise<void> {
  await chunk(writes, WRITE_CHUNK_SIZE).reduce(
    (previous, group) =>
      previous.then(async () => {
        await model.bulkWrite([...group], { session });
      }),
    Promise.resolve(),
  );
}

async function writeOps(
  projectId: unknown,
  ops: readonly ProjectOp[],
  session: ClientSession,
): Promise<void> {
  await writeInChunks(Page, toPageWrites(projectId, ops), session);
  await writeInChunks(Node, toNodeWrites(projectId, ops), session);
}

function toRowOps(rows: ProjectRows): readonly ProjectOp[] {
  return [
    ...rows.pages.map((page): ProjectOp => ({ kind: "upsertPage", page })),
    ...rows.nodes.map((node): ProjectOp => ({ kind: "upsertNode", node })),
  ];
}

export async function writeDocumentRows(
  projectId: unknown,
  doc: DocumentState,
  session: ClientSession,
): Promise<void> {
  await writeOps(projectId, toRowOps(documentToRows(doc)), session);
  await Project.updateOne(
    { _id: projectId },
    {
      $set: {
        storage: "nodes",
        currentPageId: doc.currentPageId,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    },
    { session },
  );
}

function revFilter(projectId: string, baseRev: number) {
  return baseRev === 0
    ? { _id: projectId, $or: [{ rev: 0 }, { rev: { $exists: false } }] }
    : { _id: projectId, rev: baseRev };
}

async function commitRev(
  projectId: string,
  changes: ProjectChanges,
  fields: Readonly<Record<string, unknown>>,
  session: ClientSession,
): Promise<ApplyResult> {
  const saved = await Project.findOneAndUpdate(
    revFilter(projectId, changes.baseRev),
    {
      $inc: { rev: 1 },
      $set: { ...fields, lastChangeId: changes.changeId },
    },
    { new: true, session, projection: { updatedAt: 1, rev: 1 } },
  ).lean<IProjectSaved>();
  if (saved !== null) return { kind: "applied", saved };

  const current = await Project.findById(projectId)
    .session(session)
    .select("rev")
    .lean<{ rev?: number }>();
  return {
    kind: "conflict",
    rev: current === null ? 0 : resolveStoredRev(current),
  };
}

async function applyNodesChanges(
  source: ProjectDataSource,
  changes: ProjectChanges,
  session: ClientSession,
): Promise<ApplyResult> {
  if (!isNodesProject(source)) return UNREADABLE_PROJECT;

  const result = await commitRev(
    String(source._id),
    changes,
    { currentPageId: changes.currentPageId },
    session,
  );
  if (result.kind === "applied") {
    await writeOps(source._id, changes.ops, session);
  }
  return result;
}

interface ChangeSource extends ProjectDataSource {
  readonly rev?: number;
  readonly lastChangeId?: string | null;
  readonly updatedAt: string;
}

function isRepeatedChange(
  source: ChangeSource,
  changes: ProjectChanges,
): boolean {
  return (
    source.lastChangeId === changes.changeId &&
    resolveStoredRev(source) === changes.baseRev + 1
  );
}

export async function applyProjectChanges(
  projectId: string,
  changes: ProjectChanges,
): Promise<ApplyResult> {
  return mongoose.connection.transaction(
    async (session): Promise<ApplyResult> => {
      const source = await Project.findById(projectId)
        .session(session)
        .select("storage rev lastChangeId updatedAt")
        .lean<ChangeSource>();
      if (source === null) return { kind: "not-found" };

      if (isRepeatedChange(source, changes)) {
        return {
          kind: "applied",
          saved: {
            _id: String(source._id),
            updatedAt: source.updatedAt,
            rev: resolveStoredRev(source),
          },
        };
      }

      return applyNodesChanges(source, changes, session);
    },
  );
}

export async function deleteProjectDocuments(
  projectIds: readonly unknown[],
  session: ClientSession,
): Promise<void> {
  await Page.deleteMany({ projectId: { $in: projectIds } }, { session });
  await Node.deleteMany({ projectId: { $in: projectIds } }, { session });
}
