import { isTombstone } from "./components/tombstone";
import type { DocumentState, PageState } from "./document";

function isVisibleNode(page: PageState, nodeId: string): boolean {
  if (!Object.hasOwn(page.nodes, nodeId)) return false;
  const node = page.nodes[nodeId];
  if (node === undefined) return false;
  return node.props.visible && !isTombstone(node);
}

function isFrameWithContent(page: PageState, nodeId: string): boolean {
  const node = page.nodes[nodeId];
  if (node === undefined) return false;
  return (
    node.kind === "FRAME" &&
    node.children.some((childId) => isVisibleNode(page, childId))
  );
}

export function selectThumbnailRoots(page: PageState): readonly string[] {
  const visibleRoots = page.rootIds.filter((id) => isVisibleNode(page, id));
  const firstFrame =
    visibleRoots.find((id) => isFrameWithContent(page, id)) ?? null;
  return firstFrame === null ? visibleRoots : [firstFrame];
}

interface CoverDocument {
  readonly pages: readonly Pick<PageState, "id">[];
}

export interface ThumbnailMark {
  readonly version: number;
  readonly coverKey: string | null;
}

export function resolveCoverKey(
  doc: CoverDocument,
  coverPageId: string | null,
): string | null {
  if (coverPageId === null) return null;
  return doc.pages.some((page) => page.id === coverPageId) ? coverPageId : null;
}

export function shouldSaveThumbnail(
  doc: Pick<DocumentState, "version" | "savedVersion" | "currentPageId"> &
    CoverDocument,
  mark: ThumbnailMark | null,
  coverPageId: string | null,
): boolean {
  if (doc.version !== doc.savedVersion) return false;
  const coverKey = resolveCoverKey(doc, coverPageId);
  if (coverKey !== null && coverKey !== doc.currentPageId) return false;
  if (mark === null) return true;
  return mark.version !== doc.version || mark.coverKey !== coverKey;
}
