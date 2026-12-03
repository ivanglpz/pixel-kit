import {
  type DocumentState,
  type PageState,
  type StoredNode,
} from "./document";
import { readPageRole } from "./components/parse";
import type { PageRole } from "./components/types";
import {
  isRecord,
  parseNodeProps,
  readBoolean,
  readNullableString,
  readNumber,
  readPoint,
  readString,
} from "./schema";
import {
  NODE_KINDS,
  type NodeKind,
  type NodeProps,
  type NodeTree,
  type PageData,
  type Viewport,
} from "./types";

export interface PageRow {
  readonly pageId: string;
  readonly name: string;
  readonly color: string;
  readonly isVisible: boolean;
  readonly viewport: Viewport;
  readonly variableModeId: string | null;
  readonly role: PageRole;
  readonly rootIds: readonly string[];
  readonly order: number;
}

export interface NodeRow {
  readonly pageId: string;
  readonly nodeId: string;
  readonly kind: NodeKind;
  readonly parentId: string | null;
  readonly children: readonly string[];
  readonly props: NodeProps;
}

export interface ProjectRows {
  readonly pages: readonly PageRow[];
  readonly nodes: readonly NodeRow[];
}

export function toPageRow(page: PageState, order: number): PageRow {
  return {
    pageId: page.id,
    name: page.name,
    color: page.color,
    isVisible: page.isVisible,
    viewport: page.viewport,
    variableModeId: page.variableModeId,
    role: page.role,
    rootIds: page.rootIds,
    order,
  };
}

export function toNodeRow(pageId: string, node: StoredNode): NodeRow {
  return {
    pageId,
    nodeId: node.id,
    kind: node.kind,
    parentId: node.parentId,
    children: node.children,
    props: node.props,
  };
}

export function documentToRows(doc: DocumentState): ProjectRows {
  return {
    pages: doc.pages.map(toPageRow),
    nodes: doc.pages.flatMap((page) =>
      Object.values(page.nodes).map((node) => toNodeRow(page.id, node)),
    ),
  };
}

function buildTree(
  rows: Readonly<Record<string, NodeRow>>,
  nodeId: string,
  parentId: string | null,
  path: readonly string[],
): NodeTree | null {
  const row = Object.hasOwn(rows, nodeId) ? rows[nodeId] : undefined;
  if (row === undefined || path.includes(nodeId)) return null;
  return {
    id: nodeId,
    kind: row.kind,
    parentId,
    props: row.props,
    children: row.children.flatMap((childId) => {
      const child = buildTree(rows, childId, nodeId, [...path, nodeId]);
      return child === null ? [] : [child];
    }),
  };
}

export function buildPage(page: PageRow, nodes: readonly NodeRow[]): PageData {
  const rows = Object.fromEntries(
    nodes
      .filter((node) => node.pageId === page.pageId)
      .map((node) => [node.nodeId, node]),
  );
  return {
    id: page.pageId,
    name: page.name,
    color: page.color,
    isVisible: page.isVisible,
    viewport: page.viewport,
    variableModeId: page.variableModeId,
    role: page.role,
    roots: page.rootIds.flatMap((rootId) => {
      const root = buildTree(rows, rootId, null, []);
      return root === null ? [] : [root];
    }),
  };
}

export function rowsToPages(rows: ProjectRows): readonly PageData[] {
  return rows.pages
    .toSorted((first, second) => first.order - second.order)
    .map((page) => buildPage(page, rows.nodes));
}

function readIdList(value: unknown): readonly string[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.filter((item): item is string => typeof item === "string");
  return ids.length === value.length ? ids : null;
}

function readViewport(value: unknown): Viewport {
  const record = isRecord(value) ? value : {};
  return {
    scale: readPoint(record.scale, { x: 1, y: 1 }),
    position: readPoint(record.position, { x: 0, y: 0 }),
  };
}

export function parsePageRow(raw: unknown): PageRow | null {
  if (!isRecord(raw)) return null;
  const pageId = readNullableString(raw.pageId);
  const rootIds = readIdList(raw.rootIds);
  if (pageId === null || rootIds === null) return null;
  return {
    pageId,
    name: readString(raw.name, "Page"),
    color: readString(raw.color, "#ffffff"),
    isVisible: readBoolean(raw.isVisible, true),
    viewport: readViewport(raw.viewport),
    variableModeId: readNullableString(raw.variableModeId),
    role: readPageRole(raw.role),
    rootIds,
    order: readNumber(raw.order, 0),
  };
}

export function parseNodeRow(raw: unknown): NodeRow | null {
  if (!isRecord(raw)) return null;
  const pageId = readNullableString(raw.pageId);
  const nodeId = readNullableString(raw.nodeId);
  const kind = NODE_KINDS.find((candidate) => candidate === raw.kind) ?? null;
  const children = readIdList(raw.children);
  if (pageId === null || nodeId === null || kind === null) return null;
  if (children === null || !isRecord(raw.props)) return null;
  return {
    pageId,
    nodeId,
    kind,
    parentId: readNullableString(raw.parentId),
    children,
    props: parseNodeProps(raw.props),
  };
}

export type StoredPageRow = Omit<PageRow, "role"> | PageRow;

export type StoredNodeRow = Omit<NodeRow, "props"> & {
  readonly props: Readonly<Record<string, unknown>>;
};

export function toStoredPageRow(row: PageRow): StoredPageRow {
  const { role, ...rest } = row;
  return role === "canvas" ? rest : row;
}

export function toStoredNodeRow(row: NodeRow): StoredNodeRow {
  const { component, instance, ...props } = row.props;
  return {
    ...row,
    props: {
      ...props,
      ...(component === null ? {} : { component }),
      ...(instance === null ? {} : { instance }),
    },
  };
}
