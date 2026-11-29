import mongoose, {
  type AnyBulkWriteOperation,
  type ClientSession,
} from "mongoose";
import {
  applyOpsToRows,
  chunk,
  CURRENT_SCHEMA_VERSION,
  documentToRows,
  jsonToRowsRead,
  loadProjectJson,
  parseNodeRow,
  parsePageRow,
  rowsToDocumentState,
  serializeProjectJson,
  type DocumentState,
  type LoadResult,
  type NodeRow,
  type PageRow,
  type ProjectChanges,
  type ProjectOp,
  type ProjectRows,
  type RowsRead,
} from "@/editor/document";
import { Node } from "./schemas/nodes";
import { Page } from "./schemas/pages";
import { readProjectStorage } from "./projectStorage";
import { Project, type ProjectStorage } from "./schemas/projects";
import type { IProjectSaved } from "./schemas/types";
import type { ServerTiming } from "@/utils/server-timing";

const WRITE_CHUNK_SIZE = 1000;

export const ROW_PROJECTION = { _id: 0, projectId: 0 } as const;

export interface ProjectDataSource {
  readonly _id: unknown;
  readonly storage?: ProjectStorage;
  readonly data?: string;
  readonly currentPageId?: string | null;
}

export type MigrationResult =
  | { readonly kind: "migrated" }
  | { readonly kind: "unreadable"; readonly reason: string };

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

interface ResolvedDocument {
  readonly data: string;
  readonly currentPageId: string | null;
}

function rowsToDocument(
  rows: ProjectRows,
  selectedId: string | null,
): ResolvedDocument {
  const doc = rowsToDocumentState(rows, selectedId);
  return { data: serializeProjectJson(doc), currentPageId: doc.currentPageId };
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

async function readNodesProjectData(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<string> {
  const rows = await readNodeRows(project, timing);
  return timing.measure(
    "build",
    () => rowsToDocument(rows, project.currentPageId ?? null).data,
  );
}

export function resolveStoredRev(source: { readonly rev?: number }): number {
  // eslint-disable-next-line no-restricted-syntax -- documents saved before `rev` existed have no field, and 0 is their real revision
  return source.rev ?? 0;
}

export function resolveStoredData(source: { readonly data?: string }): string {
  // eslint-disable-next-line no-restricted-syntax -- documents with no `data` stored an empty project, so the empty string is what the parser expects
  return source.data ?? "";
}

async function readLegacyData(projectId: unknown): Promise<string> {
  const source = await Project.findById(projectId)
    .select("data")
    .lean<{ data?: string }>();
  return source === null ? "" : resolveStoredData(source);
}

async function readStoredLegacyData(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<string> {
  return (
    project.data ??
    (await timing.measure("legacy", () => readLegacyData(project._id)))
  );
}

export async function withResolvedData<
  Project extends ProjectDataSource & { readonly rev?: number },
>(
  project: Project,
  timing: ServerTiming,
): Promise<Project & { data: string; rev: number }> {
  const data =
    project.storage === "nodes"
      ? await readNodesProjectData(project, timing)
      : await readStoredLegacyData(project, timing);
  return { ...project, data, rev: resolveStoredRev(project) };
}

export async function readProjectRows(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<RowsRead> {
  if (project.storage === "nodes") {
    return {
      kind: "ok",
      rows: await readNodeRows(project, timing),
      currentPageId: project.currentPageId ?? null,
      droppedCount: 0,
    };
  }
  return jsonToRowsRead(await readStoredLegacyData(project, timing));
}

export async function readProjectDocumentState(
  project: ProjectDataSource,
  timing: ServerTiming,
): Promise<LoadResult> {
  if (project.storage !== "nodes") {
    return loadProjectJson(await readStoredLegacyData(project, timing));
  }
  const rows = await readNodeRows(project, timing);
  return {
    kind: "ok",
    doc: rowsToDocumentState(rows, project.currentPageId ?? null),
    dropped: [],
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

export async function migrateLegacyProject(
  project: ProjectDataSource,
  session: ClientSession,
): Promise<MigrationResult> {
  const loaded = loadProjectJson(resolveStoredData(project));
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason };
  }
  if (loaded.dropped.length > 0) {
    return { kind: "unreadable", reason: "dropped-nodes" };
  }

  await writeDocumentRows(project._id, loaded.doc, session);
  return { kind: "migrated" };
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
  if (source.storage !== "nodes") {
    const migration = await migrateLegacyProject(source, session);
    if (migration.kind === "unreadable") return migration;
  }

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

async function applyLegacyChanges(
  source: ProjectDataSource,
  changes: ProjectChanges,
  session: ClientSession,
): Promise<ApplyResult> {
  const loaded = loadProjectJson(resolveStoredData(source));
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason };
  }
  if (loaded.dropped.length > 0) {
    return { kind: "unreadable", reason: "dropped-nodes" };
  }

  const { data, currentPageId } = rowsToDocument(
    applyOpsToRows(documentToRows(loaded.doc), changes.ops),
    changes.currentPageId,
  );
  return commitRev(
    String(source._id),
    changes,
    { data, currentPageId, schemaVersion: CURRENT_SCHEMA_VERSION },
    session,
  );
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

async function withLegacyDataIn(
  source: ChangeSource,
  session: ClientSession,
): Promise<ChangeSource> {
  if (source.storage === "nodes") return source;
  const legacy = await Project.findById(source._id)
    .session(session)
    .select("data")
    .lean<{ data?: string }>();
  return legacy === null ? source : { ...source, data: legacy.data };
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

      const withData = await withLegacyDataIn(source, session);
      const writesNodes =
        source.storage === "nodes" || readProjectStorage() === "nodes";
      return writesNodes
        ? applyNodesChanges(withData, changes, session)
        : applyLegacyChanges(withData, changes, session);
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
