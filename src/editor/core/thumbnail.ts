import type { DocumentState, PageState, StoredNode } from "./document";

function isVisibleNode(page: PageState, nodeId: string): boolean {
  return Object.hasOwn(page.nodes, nodeId) && page.nodes[nodeId].props.visible;
}

function isFrame(node: StoredNode): boolean {
  return node.kind === "FRAME";
}

export function selectThumbnailRoots(page: PageState): readonly string[] {
  const visibleRoots = page.rootIds.filter((id) => isVisibleNode(page, id));
  const firstFrame = visibleRoots.find((id) => isFrame(page.nodes[id])) ?? null;
  return firstFrame === null ? visibleRoots : [firstFrame];
}

export function shouldSaveThumbnail(
  doc: Pick<DocumentState, "version" | "savedVersion">,
  thumbnailVersion: number | null,
): boolean {
  return doc.version === doc.savedVersion && doc.version !== thumbnailVersion;
}
