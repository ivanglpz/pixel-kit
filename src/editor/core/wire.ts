import {
  createDocumentState,
  getPage,
  type DocumentState,
  type PageHydration,
  type PageState,
} from "./document";
import { pagesSchemaVersion, propsSchemaVersion } from "./components/version";
import { CURRENT_SCHEMA_VERSION } from "./migrations";
import {
  buildPage,
  parsePageRow,
  rowsToPages,
  toStoredPageRow,
  type NodeRow,
  type PageRow,
  type ProjectRows,
  type StoredPageRow,
} from "./records";
import {
  isRecord,
  readNullableString,
  type DroppedNode,
  type JsonRecord,
} from "./schema";
import type { LoadResult } from "./serializer";
import {
  compactNodeProps,
  expandNodeProps,
  type CompactNodeProps,
} from "./stored-props";
import { NODE_KINDS, type NodeKind, type PageData } from "./types";

export const WIRE_FORMAT = "rows-v1";

export interface WireNode {
  readonly id: string;
  readonly kind: NodeKind;
  readonly children: readonly string[];
  readonly props: CompactNodeProps;
}

export type WirePage = StoredPageRow & {
  readonly nodes: readonly WireNode[];
};

export interface WireProject {
  readonly format: typeof WIRE_FORMAT;
  readonly schemaVersion: number;
  readonly currentPageId: string | null;
  readonly pages: readonly WirePage[];
}

export interface WirePagePayload {
  readonly rev: number;
  readonly document: WireProject;
}

export type PageHydrationRead =
  | {
      readonly kind: "ok";
      readonly hydration: PageHydration;
      readonly dropped: readonly DroppedNode[];
    }
  | { readonly kind: "invalid"; readonly reason: string };

type ParsedWireNode =
  | { readonly kind: "ok"; readonly row: NodeRow }
  | { readonly kind: "dropped"; readonly dropped: DroppedNode };

interface ParsedWirePage {
  readonly row: PageRow | null;
  readonly nodes: readonly NodeRow[];
  readonly dropped: readonly DroppedNode[];
}

export function rowsToDocumentState(
  rows: ProjectRows,
  selectedId: string | null,
): DocumentState {
  const pages = rowsToPages(rows);
  const currentPageId = pages.some((page) => page.id === selectedId)
    ? selectedId
    : (pages[0]?.id ?? null);
  return createDocumentState({
    schemaVersion: pagesSchemaVersion(pages),
    pages,
    currentPageId,
  });
}

function toPendingPage(row: PageRow): PageState {
  return {
    id: row.pageId,
    status: "pending",
    name: row.name,
    color: row.color,
    isVisible: row.isVisible,
    viewport: row.viewport,
    variableModeId: row.variableModeId,
    role: row.role,
    rootIds: row.rootIds,
    nodes: {},
  };
}

export function pageRowsToDocumentState(
  rows: readonly PageRow[],
  selectedId: string | null,
): DocumentState {
  const pages = rows
    .toSorted((first, second) => first.order - second.order)
    .map(toPendingPage);
  const currentPageId = pages.some((page) => page.id === selectedId)
    ? selectedId
    : (pages[0]?.id ?? null);
  return {
    ...createDocumentState({
      schemaVersion: propsSchemaVersion(
        [],
        rows.map((row) => row.role),
      ),
      pages: [],
      currentPageId,
    }),
    pages,
  };
}

function toWireNode(row: NodeRow): WireNode {
  return {
    id: row.nodeId,
    kind: row.kind,
    children: row.children,
    props: compactNodeProps(row.props),
  };
}

export function rowsToWireProject(
  rows: ProjectRows,
  currentPageId: string | null,
): WireProject {
  const nodesByPage = Object.groupBy(rows.nodes, (node) => node.pageId);
  return {
    format: WIRE_FORMAT,
    schemaVersion: propsSchemaVersion(
      rows.nodes.map((node) => node.props),
      rows.pages.map((page) => page.role),
    ),
    currentPageId,
    pages: rows.pages
      .toSorted((first, second) => first.order - second.order)
      .map((page) => ({
        ...toStoredPageRow(page),
        nodes: (nodesByPage[page.pageId] ?? []).map(toWireNode),
      })),
  };
}

function readChildIds(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function parseWireNode(
  raw: unknown,
  pageId: string,
  path: string,
): ParsedWireNode {
  if (!isRecord(raw)) {
    return {
      kind: "dropped",
      dropped: { path, id: null, reason: "not-an-object" },
    };
  }
  const id = readNullableString(raw.id);
  if (id === null) {
    return { kind: "dropped", dropped: { path, id, reason: "missing-id" } };
  }
  const kind = NODE_KINDS.find((candidate) => candidate === raw.kind) ?? null;
  if (kind === null) {
    return { kind: "dropped", dropped: { path, id, reason: "unknown-tool" } };
  }
  if (!isRecord(raw.props)) {
    return { kind: "dropped", dropped: { path, id, reason: "missing-state" } };
  }
  return {
    kind: "ok",
    row: {
      pageId,
      nodeId: id,
      kind,
      parentId: null,
      children: readChildIds(raw.children),
      props: expandNodeProps(raw.props),
    },
  };
}

function parseWirePage(raw: unknown, index: number): ParsedWirePage {
  const path = `pages[${index}]`;
  if (!isRecord(raw)) {
    return {
      row: null,
      nodes: [],
      dropped: [{ path, id: null, reason: "not-an-object" }],
    };
  }
  const row = parsePageRow(raw);
  if (row === null) {
    return {
      row: null,
      nodes: [],
      dropped: [{ path, id: null, reason: "missing-id" }],
    };
  }
  const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const parsed = rawNodes.map((node, nodeIndex) =>
    parseWireNode(node, row.pageId, `${path}.nodes[${nodeIndex}]`),
  );
  return {
    row,
    nodes: parsed.flatMap((node) => (node.kind === "ok" ? [node.row] : [])),
    dropped: parsed.flatMap((node) =>
      node.kind === "dropped" ? [node.dropped] : [],
    ),
  };
}

function isSupportedWire(wire: JsonRecord): boolean {
  return (
    wire.format === WIRE_FORMAT &&
    typeof wire.schemaVersion === "number" &&
    wire.schemaVersion <= CURRENT_SCHEMA_VERSION
  );
}

export function wireToDocument(wire: unknown): LoadResult {
  if (!isRecord(wire)) return { kind: "invalid", reason: "not-an-object" };
  if (!isSupportedWire(wire)) {
    return { kind: "invalid", reason: "unsupported-version" };
  }
  const rawPages = Array.isArray(wire.pages) ? wire.pages : [];
  const parsed = rawPages.map(parseWirePage);
  const rows: ProjectRows = {
    pages: parsed.flatMap((page) => (page.row === null ? [] : [page.row])),
    nodes: parsed.flatMap((page) => page.nodes),
  };
  return {
    kind: "ok",
    doc: rowsToDocumentState(rows, readNullableString(wire.currentPageId)),
    dropped: parsed.flatMap((page) => page.dropped),
  };
}

export function wireToPageHydration(
  wire: unknown,
  pageId: string,
): PageHydrationRead {
  const loaded = wireToDocument(wire);
  if (loaded.kind === "invalid") return loaded;
  const page = getPage(loaded.doc, pageId);
  if (page === null) return { kind: "invalid", reason: "missing-page" };
  return {
    kind: "ok",
    hydration: { rootIds: page.rootIds, nodes: page.nodes },
    dropped: loaded.dropped,
  };
}

export function wirePageToPageData(page: unknown): PageData | null {
  const parsed = parseWirePage(page, 0);
  return parsed.row === null ? null : buildPage(parsed.row, parsed.nodes);
}
