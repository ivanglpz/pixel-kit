import { queryRect, type Rect, type SpatialIndex } from "../spatial-index";

function toggleId(
  selectedIds: readonly string[],
  nodeId: string,
): readonly string[] {
  return selectedIds.includes(nodeId)
    ? selectedIds.filter((selectedId) => selectedId !== nodeId)
    : [...selectedIds, nodeId];
}

export function resolveClickSelection(
  selectedIds: readonly string[],
  hitId: string | null,
  isAdditive: boolean,
): readonly string[] {
  if (hitId === null) return isAdditive ? selectedIds : [];
  if (isAdditive) return toggleId(selectedIds, hitId);
  return selectedIds.includes(hitId) ? selectedIds : [hitId];
}

function isPickableRoot(index: SpatialIndex, nodeId: string): boolean {
  const entry = Object.hasOwn(index.byId, nodeId)
    ? index.byId[nodeId]
    : undefined;
  if (entry === undefined) return false;
  return entry.depth === 0 && entry.isHittable;
}

export function pickRootsInRect(
  index: SpatialIndex,
  rect: Rect,
): readonly string[] {
  return queryRect(index, rect).filter((id) => isPickableRoot(index, id));
}

export function resolveMarqueeSelection(
  selectedIds: readonly string[],
  pickedIds: readonly string[],
  isAdditive: boolean,
): readonly string[] {
  if (!isAdditive) return pickedIds;
  return [
    ...selectedIds,
    ...pickedIds.filter((id) => !selectedIds.includes(id)),
  ];
}
