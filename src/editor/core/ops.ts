import {
  getNode,
  getPage,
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
} from "./records";
import { isRecord, readNullableString } from "./schema";

export const MAX_OPS_PER_REQUEST = 1000;

export type ProjectOp =
  | { readonly kind: "upsertPage"; readonly page: PageRow }
  | { readonly kind: "deletePage"; readonly pageId: string }
  | { readonly kind: "upsertNode"; readonly node: NodeRow }
  | {
      readonly kind: "deleteNode";
      readonly pageId: string;
      readonly nodeId: string;
    };

export interface ProjectChanges {
  readonly baseRev: number;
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
    hasSameIds(saved.rootIds, page.rootIds)
  );
}

function diffPage(
  saved: PageState | null,
  savedOrder: number,
  page: PageState,
  order: number,
): readonly ProjectOp[] {
  const pageOps: readonly ProjectOp[] =
    saved !== null && hasSamePageRow(saved, savedOrder, page, order)
      ? []
      : [{ kind: "upsertPage", page: toPageRow(page, order) }];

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

  return [...pageOps, ...upserts, ...removals];
}

export function diffDocuments(
  saved: DocumentState,
  current: DocumentState,
): readonly ProjectOp[] {
  const deletedPages = saved.pages
    .filter((page) => getPage(current, page.id) === null)
    .map((page): ProjectOp => ({ kind: "deletePage", pageId: page.id }));
  const pageOps = current.pages.flatMap((page, order) =>
    diffPage(
      getPage(saved, page.id),
      saved.pages.findIndex((candidate) => candidate.id === page.id),
      page,
      order,
    ),
  );
  return [...deletedPages, ...pageOps];
}

export function chunk<Item>(
  items: readonly Item[],
  size: number,
): readonly (readonly Item[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

function parseOp(raw: unknown): ProjectOp | null {
  if (!isRecord(raw)) return null;
  switch (raw.kind) {
    case "upsertPage": {
      const page = parsePageRow(raw.page);
      return page === null ? null : { kind: "upsertPage", page };
    }
    case "deletePage": {
      const pageId = readNullableString(raw.pageId);
      return pageId === null ? null : { kind: "deletePage", pageId };
    }
    case "upsertNode": {
      const node = parseNodeRow(raw.node);
      return node === null ? null : { kind: "upsertNode", node };
    }
    case "deleteNode": {
      const pageId = readNullableString(raw.pageId);
      const nodeId = readNullableString(raw.nodeId);
      return pageId === null || nodeId === null
        ? null
        : { kind: "deleteNode", pageId, nodeId };
    }
    default:
      return null;
  }
}

export function parseProjectChanges(raw: unknown): ProjectChanges | null {
  if (!isRecord(raw)) return null;
  const { baseRev, ops } = raw;
  if (typeof baseRev !== "number" || !Number.isInteger(baseRev)) return null;
  if (baseRev < 0 || !Array.isArray(ops)) return null;
  if (ops.length > MAX_OPS_PER_REQUEST) return null;

  const parsed = ops.map(parseOp);
  const valid = parsed.flatMap((op) => (op === null ? [] : [op]));
  if (valid.length !== parsed.length) return null;

  return {
    baseRev,
    currentPageId: readNullableString(raw.currentPageId),
    ops: valid,
  };
}
