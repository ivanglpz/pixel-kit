import {
  getNode,
  getPage,
  isPagePending,
  type DocumentState,
  type PageState,
} from "./document";
import {
  parseNodeRow,
  parsePageRow,
  toNodeRow,
  toPageRow,
  type NodeRow,
  type PageRow,
  type ProjectRows,
} from "./records";
import { isRecord, readNullableString, type JsonRecord } from "./schema";

export const MAX_OPS_PER_REQUEST = 20000;
export const MAX_CHANGE_ID_LENGTH = 128;

export type ProjectOp =
  | { readonly kind: "upsertPage"; readonly page: PageRow }
  | { readonly kind: "deletePage"; readonly pageId: string }
  | { readonly kind: "upsertNode"; readonly node: NodeRow }
  | {
      readonly kind: "deleteNode";
      readonly pageId: string;
      readonly nodeId: string;
    };

export class UnloadedBaselineError extends Error {
  readonly pageId: string;

  constructor(pageId: string) {
    super(`The saved copy of page ${pageId} isn't loaded yet`);
    this.pageId = pageId;
  }
}

export interface ProjectChanges {
  readonly baseRev: number;
  readonly changeId: string;
  readonly currentPageId: string | null;
  readonly ops: readonly ProjectOp[];
}

function hasSameIds(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return (
    left.length === right.length &&
    left.every((id, index) => id === right[index])
  );
}

function hasSamePageRow(
  saved: PageState,
  savedOrder: number,
  page: PageState,
  order: number,
): boolean {
  return (
    savedOrder === order &&
    saved.name === page.name &&
    saved.color === page.color &&
    saved.isVisible === page.isVisible &&
    saved.viewport === page.viewport &&
    saved.variableModeId === page.variableModeId &&
    saved.role === page.role &&
    hasSameIds(saved.rootIds, page.rootIds)
  );
}

interface PageDiff {
  readonly pageOps: readonly ProjectOp[];
  readonly upserts: readonly ProjectOp[];
  readonly removals: readonly ProjectOp[];
}

function isSavedPending(saved: PageState | null): boolean {
  return saved !== null && isPagePending(saved);
}

function diffNodes(
  saved: PageState | null,
  page: PageState,
): Omit<PageDiff, "pageOps"> {
  if (isSavedPending(saved) && !isPagePending(page)) {
    throw new UnloadedBaselineError(page.id);
  }
  if (isPagePending(page)) return { upserts: [], removals: [] };
  const upserts = Object.values(page.nodes)
    .filter((node) => saved === null || getNode(saved, node.id) !== node)
    .map(
      (node): ProjectOp => ({
        kind: "upsertNode",
        node: toNodeRow(page.id, node),
      }),
    );
  const removals =
    saved === null
      ? []
      : Object.keys(saved.nodes)
          .filter((nodeId) => getNode(page, nodeId) === null)
          .map(
            (nodeId): ProjectOp => ({
              kind: "deleteNode",
              pageId: page.id,
              nodeId,
            }),
          );
  return { upserts, removals };
}

function withSavedRootIds(saved: PageState | null, page: PageState): PageState {
  if (saved === null || !isPagePending(page)) return page;
  return { ...page, rootIds: saved.rootIds };
}

function diffPage(
  saved: PageState | null,
  savedOrder: number,
  page: PageState,
  order: number,
): PageDiff {
  const row = withSavedRootIds(saved, page);
  const pageOps: readonly ProjectOp[] =
    saved !== null && hasSamePageRow(saved, savedOrder, row, order)
      ? []
      : [{ kind: "upsertPage", page: toPageRow(row, order) }];

  return { pageOps, ...diffNodes(saved, page) };
}

export function diffDocuments(
  saved: DocumentState,
  current: DocumentState,
): readonly ProjectOp[] {
  const deletedPages = saved.pages
    .filter((page) => getPage(current, page.id) === null)
    .map((page): ProjectOp => ({ kind: "deletePage", pageId: page.id }));
  const diffs = current.pages.map((page, order) =>
    diffPage(
      getPage(saved, page.id),
      saved.pages.findIndex((candidate) => candidate.id === page.id),
      page,
      order,
    ),
  );
  return [
    ...diffs.flatMap((diff) => diff.upserts),
    ...diffs.flatMap((diff) => diff.removals),
    ...deletedPages,
    ...diffs.flatMap((diff) => diff.pageOps),
  ];
}

export function chunk<Item>(
  items: readonly Item[],
  size: number,
): readonly (readonly Item[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

function toNodeKey(pageId: string, nodeId: string): string {
  return `${pageId}\u0000${nodeId}`;
}

export function applyOpsToRows(
  rows: ProjectRows,
  ops: readonly ProjectOp[],
): ProjectRows {
  const upsertedPages = ops.flatMap((op): [string, PageRow][] =>
    op.kind === "upsertPage" ? [[op.page.pageId, op.page]] : [],
  );
  const deletedPageIds = ops.flatMap((op): string[] =>
    op.kind === "deletePage" ? [op.pageId] : [],
  );
  const upsertedNodes = ops.flatMap((op): [string, NodeRow][] =>
    op.kind === "upsertNode" ? [[op.node.nodeId, op.node]] : [],
  );
  const deletedNodeKeys = Object.fromEntries(
    ops.flatMap((op): [string, true][] =>
      op.kind === "deleteNode" ? [[toNodeKey(op.pageId, op.nodeId), true]] : [],
    ),
  );

  const pages = Object.values({
    ...Object.fromEntries(rows.pages.map((page) => [page.pageId, page])),
    ...Object.fromEntries(upsertedPages),
  }).filter((page) => !deletedPageIds.includes(page.pageId));
  const nodes = Object.values({
    ...Object.fromEntries(rows.nodes.map((node) => [node.nodeId, node])),
    ...Object.fromEntries(upsertedNodes),
  }).filter(
    (node) =>
      !deletedPageIds.includes(node.pageId) &&
      !Object.hasOwn(deletedNodeKeys, toNodeKey(node.pageId, node.nodeId)),
  );

  return { pages, nodes };
}

function parseUpsertPage(raw: JsonRecord): ProjectOp | null {
  const page = parsePageRow(raw.page);
  return page === null ? null : { kind: "upsertPage", page };
}

function parseDeletePage(raw: JsonRecord): ProjectOp | null {
  const pageId = readNullableString(raw.pageId);
  return pageId === null ? null : { kind: "deletePage", pageId };
}

function parseUpsertNode(raw: JsonRecord): ProjectOp | null {
  const node = parseNodeRow(raw.node);
  return node === null ? null : { kind: "upsertNode", node };
}

function parseDeleteNode(raw: JsonRecord): ProjectOp | null {
  const pageId = readNullableString(raw.pageId);
  const nodeId = readNullableString(raw.nodeId);
  return pageId === null || nodeId === null
    ? null
    : { kind: "deleteNode", pageId, nodeId };
}

function parseOp(raw: unknown): ProjectOp | null {
  if (!isRecord(raw)) return null;
  switch (raw.kind) {
    case "upsertPage":
      return parseUpsertPage(raw);
    case "deletePage":
      return parseDeletePage(raw);
    case "upsertNode":
      return parseUpsertNode(raw);
    case "deleteNode":
      return parseDeleteNode(raw);
    default:
      return null;
  }
}

function isValidChangeHeader(
  baseRev: unknown,
  changeId: unknown,
  ops: unknown,
): ops is readonly unknown[] {
  return (
    typeof baseRev === "number" &&
    Number.isInteger(baseRev) &&
    baseRev >= 0 &&
    typeof changeId === "string" &&
    changeId.length > 0 &&
    changeId.length <= MAX_CHANGE_ID_LENGTH &&
    Array.isArray(ops) &&
    ops.length <= MAX_OPS_PER_REQUEST
  );
}

export function parseProjectChanges(raw: unknown): ProjectChanges | null {
  if (!isRecord(raw)) return null;
  const { baseRev, changeId, ops } = raw;
  if (!isValidChangeHeader(baseRev, changeId, ops)) return null;
  if (typeof baseRev !== "number" || typeof changeId !== "string") return null;

  const parsed = ops.map(parseOp);
  const valid = parsed.flatMap((op) => (op === null ? [] : [op]));
  if (valid.length !== parsed.length) return null;

  return {
    baseRev,
    changeId,
    currentPageId: readNullableString(raw.currentPageId),
    ops: valid,
  };
}
