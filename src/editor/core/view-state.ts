import {
  getCurrentPage,
  getNode,
  getPage,
  type DocumentState,
} from "./document";

export interface ViewState {
  readonly doc: DocumentState;
  readonly selectedIds: readonly string[];
}

function keptCurrentPageId(
  local: DocumentState,
  next: DocumentState,
): string | null {
  return local.currentPageId !== null &&
    getPage(next, local.currentPageId) !== null
    ? local.currentPageId
    : next.currentPageId;
}

export function carryViewState(
  local: ViewState,
  next: DocumentState,
): ViewState {
  const doc: DocumentState = {
    ...next,
    currentPageId: keptCurrentPageId(local.doc, next),
    pages: next.pages.map((page) => {
      const localPage = getPage(local.doc, page.id);
      return localPage === null
        ? page
        : { ...page, viewport: localPage.viewport };
    }),
  };
  const page = getCurrentPage(doc);
  return {
    doc,
    selectedIds:
      page === null
        ? []
        : local.selectedIds.filter((id) => getNode(page, id) !== null),
  };
}
