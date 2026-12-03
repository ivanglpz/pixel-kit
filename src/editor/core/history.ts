import {
  applyNodeChanges,
  getNode,
  getPage,
  type DocumentState,
  type StoredNode,
} from "./document";

export const MAX_HISTORY_ENTRIES = 100;

export interface NodeChange {
  readonly id: string;
  readonly before: StoredNode | null;
  readonly after: StoredNode | null;
}

export interface Patch {
  readonly pageId: string;
  readonly nodes: readonly NodeChange[];
  readonly rootIdsBefore: readonly string[];
  readonly rootIdsAfter: readonly string[];
}

export interface PageHistory {
  readonly undo: readonly Patch[];
  readonly redo: readonly Patch[];
}

export interface HistoryState {
  readonly pages: Readonly<Record<string, PageHistory>>;
}

export interface HistoryStep {
  readonly history: HistoryState;
  readonly doc: DocumentState;
  readonly changed: readonly string[];
}

const EMPTY_PAGE_HISTORY: PageHistory = { undo: [], redo: [] };

export function createHistory(): HistoryState {
  return { pages: {} };
}

function getPageHistory(history: HistoryState, pageId: string): PageHistory {
  const pageHistory = Object.hasOwn(history.pages, pageId)
    ? history.pages[pageId]
    : undefined;
  return pageHistory === undefined ? EMPTY_PAGE_HISTORY : pageHistory;
}

function setPageHistory(
  history: HistoryState,
  pageId: string,
  pageHistory: PageHistory,
): HistoryState {
  return { pages: { ...history.pages, [pageId]: pageHistory } };
}

export function canUndo(history: HistoryState, pageId: string): boolean {
  return getPageHistory(history, pageId).undo.length > 0;
}

export function canRedo(history: HistoryState, pageId: string): boolean {
  return getPageHistory(history, pageId).redo.length > 0;
}

export function diffPatch(
  before: DocumentState,
  after: DocumentState,
  pageId: string,
  changedIds: readonly string[],
): Patch | null {
  const pageBefore = getPage(before, pageId);
  const pageAfter = getPage(after, pageId);
  if (pageBefore === null || pageAfter === null) return null;

  const ids = changedIds.filter(
    (id, index) => changedIds.indexOf(id) === index,
  );
  const nodes = ids
    .map(
      (id): NodeChange => ({
        id,
        before: getNode(pageBefore, id),
        after: getNode(pageAfter, id),
      }),
    )
    .filter((change) => change.before !== null || change.after !== null);
  const hasSameRoots =
    pageBefore.rootIds.length === pageAfter.rootIds.length &&
    pageBefore.rootIds.every((id, index) => id === pageAfter.rootIds[index]);
  if (nodes.length === 0 && hasSameRoots) return null;

  return {
    pageId,
    nodes,
    rootIdsBefore: pageBefore.rootIds,
    rootIdsAfter: pageAfter.rootIds,
  };
}

export function composePatches(first: Patch, second: Patch): Patch {
  const firstIds = first.nodes.map((change) => change.id);

  const fromFirst = first.nodes.map((change): NodeChange => {
    const later =
      second.nodes.find((candidate) => candidate.id === change.id) ?? null;
    return later === null
      ? change
      : { id: change.id, before: change.before, after: later.after };
  });
  const onlySecond = second.nodes.filter(
    (change) => !firstIds.includes(change.id),
  );

  return {
    pageId: first.pageId,
    nodes: [...fromFirst, ...onlySecond].filter(
      (change) => change.before !== null || change.after !== null,
    ),
    rootIdsBefore: first.rootIdsBefore,
    rootIdsAfter: second.rootIdsAfter,
  };
}

export function invertPatch(patch: Patch): Patch {
  return {
    pageId: patch.pageId,
    nodes: patch.nodes.map((change) => ({
      id: change.id,
      before: change.after,
      after: change.before,
    })),
    rootIdsBefore: patch.rootIdsAfter,
    rootIdsAfter: patch.rootIdsBefore,
  };
}

export function applyPatch(doc: DocumentState, patch: Patch): DocumentState {
  const upserts = patch.nodes.flatMap((change) =>
    change.after === null ? [] : [change.after],
  );
  const removals = patch.nodes.flatMap((change) =>
    change.after === null ? [change.id] : [],
  );
  return applyNodeChanges(doc, patch.pageId, {
    upserts,
    removals,
    rootIds: patch.rootIdsAfter,
  });
}

export function recordPatch(history: HistoryState, patch: Patch): HistoryState {
  const current = getPageHistory(history, patch.pageId);
  return setPageHistory(history, patch.pageId, {
    undo: [...current.undo, patch].slice(-MAX_HISTORY_ENTRIES),
    redo: [],
  });
}

export function undo(
  history: HistoryState,
  doc: DocumentState,
  pageId: string,
): HistoryStep | null {
  const current = getPageHistory(history, pageId);
  const patch = current.undo.at(-1) ?? null;
  if (patch === null) return null;

  return {
    history: setPageHistory(history, pageId, {
      undo: current.undo.slice(0, -1),
      redo: [...current.redo, patch],
    }),
    doc: applyPatch(doc, invertPatch(patch)),
    changed: patch.nodes.map((change) => change.id),
  };
}

export function redo(
  history: HistoryState,
  doc: DocumentState,
  pageId: string,
): HistoryStep | null {
  const current = getPageHistory(history, pageId);
  const patch = current.redo.at(-1) ?? null;
  if (patch === null) return null;

  return {
    history: setPageHistory(history, pageId, {
      undo: [...current.undo, patch],
      redo: current.redo.slice(0, -1),
    }),
    doc: applyPatch(doc, patch),
    changed: patch.nodes.map((change) => change.id),
  };
}
