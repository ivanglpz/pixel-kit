import { Types, type AnyBulkWriteOperation } from "mongoose";
import {
  chunk,
  parseNodeRow,
  parsePageRow,
  toStoredNodeRow,
  toStoredPageRow,
  type NodeRow,
  type PageRow,
  type ProjectOp,
  type ProjectRows,
} from "@/editor/document";
import type { ImageLayerRecord, RowScope } from "@/db/ports/records";
import type { DocumentRepository } from "@/db/ports/repositories";
import { Node } from "./schemas/nodes";
import { Page } from "./schemas/pages";
import { sessionOptions, type MongoSession } from "./session";

const WRITE_CHUNK_SIZE = 1000;

const ROW_PROJECTION = { _id: 0, projectId: 0 } as const;

const IMAGE_LAYER_KIND = "IMAGE";

interface StoredImageNode {
  readonly projectId: Types.ObjectId;
  readonly kind: string;
  readonly props?: { readonly image?: { readonly src?: unknown } };
}

function readImageSrc(node: StoredImageNode): string | null {
  const src = node.props?.image?.src;
  return typeof src === "string" ? src : null;
}

function keepParsed<Row>(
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

function rowFilter(projectId: Types.ObjectId, scope: RowScope) {
  return scope.pageId === null
    ? { projectId }
    : { projectId, pageId: scope.pageId };
}

function pageFilter(projectId: Types.ObjectId, pageId: string) {
  return { projectId, pageId };
}

function pageReplace(
  projectId: Types.ObjectId,
  page: PageRow,
): AnyBulkWriteOperation {
  return {
    replaceOne: {
      filter: pageFilter(projectId, page.pageId),
      replacement: { projectId, ...toStoredPageRow(page) },
      upsert: true,
    },
  };
}

function nodeReplace(
  projectId: Types.ObjectId,
  node: NodeRow,
): AnyBulkWriteOperation {
  return {
    replaceOne: {
      filter: { projectId, nodeId: node.nodeId },
      replacement: { projectId, ...toStoredNodeRow(node) },
      upsert: true,
    },
  };
}

function toPageWrites(
  projectId: Types.ObjectId,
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
  projectId: Types.ObjectId,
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

async function writeInChunks(
  write: (group: readonly AnyBulkWriteOperation[]) => Promise<unknown>,
  writes: readonly AnyBulkWriteOperation[],
): Promise<void> {
  await chunk(writes, WRITE_CHUNK_SIZE).reduce(
    (previous, group) =>
      previous.then(async () => {
        await write(group);
      }),
    Promise.resolve(),
  );
}

function readRows(session: MongoSession) {
  return async (projectId: string, scope: RowScope): Promise<ProjectRows> => {
    const filter = rowFilter(new Types.ObjectId(projectId), scope);
    const [rawPages, rawNodes] = await Promise.all([
      Page.find(filter, ROW_PROJECTION).session(session).lean(),
      Node.find(filter, ROW_PROJECTION).session(session).lean(),
    ]);
    return {
      pages: keepParsed(rawPages, parsePageRow, "page"),
      nodes: keepParsed(rawNodes, parseNodeRow, "node"),
    };
  };
}

function findNodePageIds(session: MongoSession) {
  return async (
    projectId: string,
    nodeIds: readonly string[],
  ): Promise<readonly string[]> => {
    if (nodeIds.length === 0) return [];
    const pageIds: unknown[] = await Node.distinct("pageId", {
      projectId: new Types.ObjectId(projectId),
      nodeId: { $in: [...nodeIds] },
    }).session(session);
    return pageIds.filter((pageId) => typeof pageId === "string");
  };
}

function listPages(session: MongoSession) {
  return async (projectId: string): Promise<readonly PageRow[]> => {
    const rawPages = await Page.find(
      { projectId: new Types.ObjectId(projectId) },
      ROW_PROJECTION,
    )
      .session(session)
      .lean();
    return keepParsed(rawPages, parsePageRow, "page");
  };
}

function applyOps(session: MongoSession) {
  return async (
    projectId: string,
    ops: readonly ProjectOp[],
  ): Promise<void> => {
    const objectId = new Types.ObjectId(projectId);
    await writeInChunks(
      (group) => Page.bulkWrite([...group], sessionOptions(session)),
      toPageWrites(objectId, ops),
    );
    await writeInChunks(
      (group) => Node.bulkWrite([...group], sessionOptions(session)),
      toNodeWrites(objectId, ops),
    );
  };
}

function listImageLayers(session: MongoSession) {
  return async (
    projectIds: readonly string[],
  ): Promise<readonly ImageLayerRecord[]> => {
    if (projectIds.length === 0) return [];
    const nodes = await Node.find({
      projectId: { $in: projectIds.map((id) => new Types.ObjectId(id)) },
      kind: IMAGE_LAYER_KIND,
    })
      .session(session)
      .select({ projectId: 1, kind: 1, "props.image.src": 1 })
      .lean<StoredImageNode[]>();
    return nodes.map((node) => ({
      projectId: node.projectId.toString(),
      kind: node.kind,
      src: readImageSrc(node),
    }));
  };
}

function removeForProjects(session: MongoSession) {
  return async (projectIds: readonly string[]): Promise<void> => {
    const filter = {
      projectId: { $in: projectIds.map((id) => new Types.ObjectId(id)) },
    };
    await Page.deleteMany(filter, sessionOptions(session));
    await Node.deleteMany(filter, sessionOptions(session));
  };
}

export function createMongoDocuments(
  session: MongoSession,
): DocumentRepository {
  return {
    readRows: readRows(session),
    findNodePageIds: findNodePageIds(session),
    listPages: listPages(session),
    applyOps: applyOps(session),
    listImageLayers: listImageLayers(session),
    deleteForProjects: removeForProjects(session),
  };
}
