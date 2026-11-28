import type { OverlayDrag } from "../core/interaction/overlay";
import type { RenderNode } from "../core/scene";
import type { VisibleIds } from "./render-index";

function subtreeIds(
  nodes: Readonly<Record<string, RenderNode>>,
  nodeId: string,
): readonly string[] {
  if (!Object.hasOwn(nodes, nodeId)) return [];
  return [
    nodeId,
    ...nodes[nodeId].children.flatMap((childId) => subtreeIds(nodes, childId)),
  ];
}

export function hiddenIdsOf(
  nodes: Readonly<Record<string, RenderNode>>,
  dragged: OverlayDrag | null,
): VisibleIds | null {
  if (dragged === null || !dragged.hidesSource) return null;
  return Object.fromEntries(
    dragged.ids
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
