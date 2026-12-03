import type { OverlayScene } from "../core/interaction/overlay-scene";
import type { RenderNode } from "../core/scene";
import type { VisibleIds } from "./render-index";

function subtreeIds(
  nodes: Readonly<Record<string, RenderNode>>,
  nodeId: string,
): readonly string[] {
  const node = Object.hasOwn(nodes, nodeId) ? nodes[nodeId] : undefined;
  if (node === undefined) return [];
  return [
    nodeId,
    ...node.children.flatMap((childId) => subtreeIds(nodes, childId)),
  ];
}

export function hiddenIdsOf(
  nodes: Readonly<Record<string, RenderNode>>,
  overlay: OverlayScene,
): VisibleIds | null {
  const { dragged, preview, editingId } = overlay;
  const draggedIds = dragged !== null && dragged.hidesSource ? dragged.ids : [];
  const previewIds = preview === null ? [] : preview.ids;
  const editingIds = editingId === null ? [] : [editingId];
  const sourceIds = [...draggedIds, ...previewIds, ...editingIds];
  if (sourceIds.length === 0) return null;
  return Object.fromEntries(
    sourceIds
      .flatMap((id) => subtreeIds(nodes, id))
      .map((id): [string, true] => [id, true]),
  );
}

export function hasSameIds(
  left: VisibleIds | null,
  right: VisibleIds | null,
): boolean {
  if (left === null || right === null) return left === right;
  const leftIds = Object.keys(left);
  return (
    leftIds.length === Object.keys(right).length &&
    leftIds.every((id) => Object.hasOwn(right, id))
  );
}
