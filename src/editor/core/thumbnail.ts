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

export function shouldSaveThumbnail(
  doc: Pick<DocumentState, "version" | "savedVersion">,
  thumbnailVersion: number | null,
): boolean {
  return doc.version === doc.savedVersion && doc.version !== thumbnailVersion;
}
