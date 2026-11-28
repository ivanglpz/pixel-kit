import mongoose, {
  type AnyBulkWriteOperation,
  type ClientSession,
} from "mongoose";
import { createDocumentState } from "../editor/core/document";
import { CURRENT_SCHEMA_VERSION } from "../editor/core/migrations";
import { chunk, type ProjectChanges, type ProjectOp } from "../editor/core/ops";
import {
  documentToRows,
  parseNodeRow,
  parsePageRow,
  rowsToPages,
  type NodeRow,
  type PageRow,
  type ProjectRows,
} from "../editor/core/records";
import {
  loadProjectJson,
  serializeProjectJson,
} from "../editor/core/serializer";
import { Node } from "./schemas/nodes";
import { Page } from "./schemas/pages";
import { Project, type ProjectStorage } from "./schemas/projects";
import type { IProjectSaved } from "./schemas/types";

const WRITE_CHUNK_SIZE = 1000;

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

function keepParsed<Row>(
  raws: readonly unknown[],
  parse: (raw: unknown) => Row | null,
): readonly Row[] {
  return raws.flatMap((raw) => {
    const row = parse(raw);
    return row === null ? [] : [row];
  });
}

async function readNodesProjectData(
  project: ProjectDataSource,
): Promise<string> {
  const [rawPages, rawNodes] = await Promise.all([
    Page.find({ projectId: project._id }).lean(),
    Node.find({ projectId: project._id }).lean(),
  ]);
  const pages = rowsToPages({
    pages: keepParsed(rawPages, parsePageRow),
    nodes: keepParsed(rawNodes, parseNodeRow),
  });
  const selectedId = project.currentPageId ?? null;
  const currentPageId = pages.some((page) => page.id === selectedId)
    ? selectedId
    : (pages[0]?.id ?? null);

  return serializeProjectJson(
    createDocumentState({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      pages,
      currentPageId,
    }),
  );
}

export async function withResolvedData<
  Project extends ProjectDataSource & { readonly rev?: number },
>(project: Project): Promise<Project & { data: string; rev: number }> {
  const data =
    project.storage === "nodes"
      ? await readNodesProjectData(project)
      : (project.data ?? "");
  return { ...project, data, rev: project.rev ?? 0 };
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
      filter: {
        ...pageFilter(projectId, node.pageId),
        nodeId: node.nodeId,
      },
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

export async function migrateLegacyProject(
  project: ProjectDataSource,
  session: ClientSession,
): Promise<MigrationResult> {
  const loaded = loadProjectJson(project.data ?? "");
  if (loaded.kind === "invalid") {
    return { kind: "unreadable", reason: loaded.reason };
  }
  if (loaded.dropped.length > 0) {
    return { kind: "unreadable", reason: "dropped-nodes" };
  }

  await writeOps(project._id, toRowOps(documentToRows(loaded.doc)), session);
  await Project.updateOne(
    { _id: project._id },
    {
      $set: {
        storage: "nodes",
        currentPageId: loaded.doc.currentPageId,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    },
    { session },
  );
  return { kind: "migrated" };
}

function revFilter(projectId: string, baseRev: number) {
  return baseRev === 0
    ? { _id: projectId, $or: [{ rev: 0 }, { rev: { $exists: false } }] }
    : { _id: projectId, rev: baseRev };
}

export async function applyProjectChanges(
  projectId: string,
  changes: ProjectChanges,
): Promise<ApplyResult> {
  return mongoose.connection.transaction(
    async (session): Promise<ApplyResult> => {
      const source = await Project.findById(projectId)
        .session(session)
        .select("storage data")
        .lean<ProjectDataSource>();
      if (source === null) return { kind: "not-found" };

      if (source.storage !== "nodes") {
        const migration = await migrateLegacyProject(source, session);
        if (migration.kind === "unreadable") return migration;
      }

      const saved = await Project.findOneAndUpdate(
        revFilter(projectId, changes.baseRev),
        {
          $inc: { rev: 1 },
          $set: { currentPageId: changes.currentPageId },
        },
        { new: true, session, projection: { updatedAt: 1, rev: 1 } },
      ).lean<IProjectSaved>();

      if (saved === null) {
        const current = await Project.findById(projectId)
          .session(session)
          .select("rev")
          .lean<{ rev?: number }>();
        return { kind: "conflict", rev: current?.rev ?? 0 };
      }

      await writeOps(projectId, changes.ops, session);
      return { kind: "applied", saved };
    },
  );
}

export async function deleteProjectDocuments(
  projectIds: readonly unknown[],
): Promise<void> {
  await Promise.all([
    Page.deleteMany({ projectId: { $in: projectIds } }),
    Node.deleteMany({ projectId: { $in: projectIds } }),
  ]);
}
