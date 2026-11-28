import { getPage, type DocumentState, type PageState } from "../document";
import {
  rejected,
  type AddPageCommand,
  type CommandResult,
  type DeletePageCommand,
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
    name: command.name,
    color: command.color,
    isVisible: true,
    viewport: { scale: DEFAULT_SCALE, position: DEFAULT_POSITION },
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
