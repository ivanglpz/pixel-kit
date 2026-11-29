import { getPage, type DocumentState, type PageState } from "../document";
import {
  rejected,
  type AddPageCommand,
  type CommandResult,
  type DeletePageCommand,
  type RenamePageCommand,
  type ReorderPageCommand,
  type SetPageColorCommand,
  type SetPageCommand,
} from "./types";

const DEFAULT_SCALE = { x: 1, y: 1 };
const DEFAULT_POSITION = { x: 0, y: 0 };

function bumped(
  doc: DocumentState,
  next: Partial<DocumentState>,
): CommandResult {
  return {
    kind: "ok",
    doc: { ...doc, ...next, version: doc.version + 1 },
    changed: [],
  };
}

export function addPage(
  doc: DocumentState,
  command: AddPageCommand,
): CommandResult {
  if (getPage(doc, command.pageId) !== null) return rejected("duplicate-id");
  const page: PageState = {
    id: command.pageId,
    status: "loaded",
    name: command.name,
    color: command.color,
    isVisible: true,
    viewport: { scale: DEFAULT_SCALE, position: DEFAULT_POSITION },
    variableModeId: null,
    rootIds: [],
    nodes: {},
  };
  return bumped(doc, {
    pages: [...doc.pages, page],
    currentPageId: command.pageId,
  });
}

export function deletePage(
  doc: DocumentState,
  command: DeletePageCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  const pages = doc.pages.filter((page) => page.id !== command.pageId);
  if (pages.length === 0) return rejected("last-page");
  return bumped(doc, {
    pages,
    currentPageId:
      doc.currentPageId === command.pageId ? pages[0].id : doc.currentPageId,
  });
}

export function setPage(
  doc: DocumentState,
  command: SetPageCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  return bumped(doc, { currentPageId: command.pageId });
}

function replacePage(
  doc: DocumentState,
  pageId: string,
  change: Partial<PageState>,
): CommandResult {
  return bumped(doc, {
    pages: doc.pages.map((page) =>
      page.id === pageId ? { ...page, ...change } : page,
    ),
  });
}

export function renamePage(
  doc: DocumentState,
  command: RenamePageCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  return replacePage(doc, command.pageId, { name: command.name });
}

export function setPageColor(
  doc: DocumentState,
  command: SetPageColorCommand,
): CommandResult {
  if (getPage(doc, command.pageId) === null) return rejected("unknown-page");
  return replacePage(doc, command.pageId, { color: command.color });
}

export function reorderPage(
  doc: DocumentState,
  command: ReorderPageCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const others = doc.pages.filter((candidate) => candidate.id !== page.id);
  const index = Math.min(Math.max(command.index, 0), others.length);
  return bumped(doc, {
    pages: [...others.slice(0, index), page, ...others.slice(index)],
  });
}
