import type {
  NodeKind,
  NodeProps,
  NodeTree,
  PageData,
  ProjectDocument,
  Viewport,
} from "./types";
import type { PageRole } from "./components/types";
import type { VariableIndex } from "./variables/types";

export interface NodeRecord {
  readonly id: string;
  readonly kind: NodeKind;
  readonly parentId: string | null;
  readonly props: NodeProps;
  readonly children: readonly string[];
}

export interface StoredNode extends NodeRecord {
  readonly version: number;
}

export type PageStatus = "loaded" | "pending";

export interface PageState {
  readonly id: string;
  readonly status: PageStatus;
  readonly name: string;
  readonly color: string;
  readonly isVisible: boolean;
  readonly viewport: Viewport;
  readonly variableModeId: string | null;
  readonly role: PageRole;
  readonly rootIds: readonly string[];
  readonly nodes: Readonly<Record<string, StoredNode>>;
}

export interface DocumentState {
  readonly schemaVersion: number;
  readonly pages: readonly PageState[];
  readonly currentPageId: string | null;
  readonly version: number;
  readonly savedVersion: number;
  readonly dirty: readonly string[];
  readonly variables: VariableIndex;
}

export const EMPTY_VARIABLE_INDEX: VariableIndex = {
  collections: [],
  variables: {},
};

export interface PageHydration {
  readonly rootIds: readonly string[];
  readonly nodes: Readonly<Record<string, StoredNode>>;
}

export interface NodeChanges {
  readonly upserts: readonly NodeRecord[];
  readonly removals: readonly string[];
  readonly rootIds: readonly string[] | null;
}

function flattenTree(tree: NodeTree): readonly StoredNode[] {
  const { children, ...data } = tree;
  const node: StoredNode = {
    ...data,
    children: children.map((child) => child.id),
    version: 0,
  };
  return [node, ...children.flatMap(flattenTree)];
}

function toPageState(page: PageData): PageState {
  const nodes = page.roots.flatMap(flattenTree);
  return {
    id: page.id,
    status: "loaded",
    name: page.name,
    color: page.color,
    isVisible: page.isVisible,
    viewport: page.viewport,
    variableModeId: page.variableModeId,
    role: page.role,
    rootIds: page.roots.map((root) => root.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

export function createDocumentState(project: ProjectDocument): DocumentState {
  return {
    schemaVersion: project.schemaVersion,
    pages: project.pages.map(toPageState),
    currentPageId: project.currentPageId,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

export function getPage(doc: DocumentState, pageId: string): PageState | null {
  return doc.pages.find((page) => page.id === pageId) ?? null;
}

export function getCurrentPage(doc: DocumentState): PageState | null {
  if (doc.currentPageId === null) return null;
  return getPage(doc, doc.currentPageId);
}

export function isPagePending(page: PageState): boolean {
  return page.status === "pending";
}

export function hasPendingPages(doc: DocumentState): boolean {
  return doc.pages.some(isPagePending);
}

export function pendingPageIds(doc: DocumentState): readonly string[] {
  return doc.pages.filter(isPagePending).map((page) => page.id);
}

export function hydratePage(
  doc: DocumentState,
  pageId: string,
  hydration: PageHydration,
): DocumentState {
  const page = getPage(doc, pageId);
  if (page === null || !isPagePending(page)) return doc;
  const loaded: PageState = {
    ...page,
    status: "loaded",
    rootIds: hydration.rootIds,
    nodes: hydration.nodes,
  };
  return {
    ...doc,
    pages: doc.pages.map((candidate) =>
      candidate.id === pageId ? loaded : candidate,
    ),
  };
}

export function carryHydratedPages(
  next: DocumentState,
  previous: DocumentState,
): DocumentState {
  return previous.pages
    .filter((page) => !isPagePending(page))
    .reduce(
      (doc, page) =>
        hydratePage(doc, page.id, { rootIds: page.rootIds, nodes: page.nodes }),
      next,
    );
}

export function getNode(page: PageState, nodeId: string): StoredNode | null {
  return Object.hasOwn(page.nodes, nodeId)
    ? (page.nodes[nodeId] ?? null)
    : null;
}

function mergeIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  const known = Object.fromEntries(current.map((id) => [id, true]));
  return [...current, ...incoming.filter((id) => !Object.hasOwn(known, id))];
}

export function applyNodeChanges(
  doc: DocumentState,
  pageId: string,
  changes: NodeChanges,
): DocumentState {
  const page = getPage(doc, pageId);
  if (page === null || isPagePending(page)) return doc;

  const kept = Object.entries(page.nodes).filter(
    ([id]) => !changes.removals.includes(id),
  );
  const upserted = changes.upserts.map((record): [string, StoredNode] => {
    const previous = getNode(page, record.id);
    const version = previous === null ? 1 : previous.version + 1;
    return [record.id, { ...record, version }];
  });
  const upsertedIds = changes.upserts.map((record) => record.id);

  const nextPage: PageState = {
    ...page,
    rootIds: changes.rootIds ?? page.rootIds,
    nodes: {
      ...Object.fromEntries(kept),
      ...Object.fromEntries(upserted),
    },
  };

  return {
    ...doc,
    pages: doc.pages.map((candidate) =>
      candidate.id === pageId ? nextPage : candidate,
    ),
    version: doc.version + 1,
    dirty: mergeIds(doc.dirty, [...upsertedIds, ...changes.removals]),
  };
}

export function setPageViewport(
  doc: DocumentState,
  pageId: string,
  viewport: Viewport,
): DocumentState {
  return {
    ...doc,
    pages: doc.pages.map((page) =>
      page.id === pageId ? { ...page, viewport } : page,
    ),
  };
}

export function hasUnsavedChanges(doc: DocumentState): boolean {
  return doc.version !== doc.savedVersion;
}

export function markSaved(doc: DocumentState): DocumentState {
  return hasUnsavedChanges(doc) || doc.dirty.length > 0
    ? { ...doc, savedVersion: doc.version, dirty: [] }
    : doc;
}

export function markUnsaved(doc: DocumentState): DocumentState {
  return {
    ...doc,
    savedVersion: doc.version - 1,
    dirty: doc.pages.flatMap((page) => Object.keys(page.nodes)),
  };
}
