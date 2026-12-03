import type { Command } from "../commands/types";
import { getNode, type PageState } from "../document";
import {
  IDENTITY_MATRIX,
  invertMatrix,
  transformVector,
  type Matrix,
} from "../matrix";
import type { SpatialIndex } from "../spatial-index";
import { collectSubtreeIds, getWorldMatrix, topLevelIds } from "../tree";
import type { Point } from "../types";
import type { DragInteraction } from "./types";

export const DRAG_THRESHOLD_PIXELS = 3;

export interface DragPlan {
  readonly commands: readonly Command[];
  readonly resultIds: readonly string[];
}

export function pickDraggableIds(
  page: PageState,
  index: SpatialIndex,
  selectedIds: readonly string[],
): readonly string[] {
  return topLevelIds(page, selectedIds).filter(
    (id) =>
      Object.hasOwn(index.byId, id) && index.byId[id]?.isHittable === true,
  );
}

export function hasCrossedThreshold(
  origin: Point,
  current: Point,
  scale: number,
): boolean {
  return (
    Math.hypot(current.x - origin.x, current.y - origin.y) * scale >=
    DRAG_THRESHOLD_PIXELS
  );
}

export function dragDelta(drag: DragInteraction): Point {
  if (!drag.hasMoved) return { x: 0, y: 0 };
  return {
    x: drag.current.x - drag.origin.x,
    y: drag.current.y - drag.origin.y,
  };
}

export function translateMatrix(
  matrix: Matrix,
  dx: number,
  dy: number,
): Matrix {
  const [a, b, c, d, e, f] = matrix;
  return [a, b, c, d, e + dx, f + dy];
}

export function toLocalDelta(
  page: PageState,
  parentId: string | null,
  delta: Point,
): Point {
  const inverse =
    invertMatrix(getWorldMatrix(page, parentId)) ?? IDENTITY_MATRIX;
  return transformVector(inverse, delta.x, delta.y);
}

export function hasSameParent(
  page: PageState,
  nodeIds: readonly string[],
  parentId: string | null,
): boolean {
  return nodeIds.every((id) => getNode(page, id)?.parentId === parentId);
}

export function planMove(
  page: PageState,
  nodeIds: readonly string[],
  delta: Point,
  dropTargetId: string | null,
): DragPlan {
  const local = toLocalDelta(page, dropTargetId, delta);
  return {
    commands: [
      {
        kind: "reparent",
        pageId: page.id,
        nodeIds,
        parentId: dropTargetId,
        index: null,
      },
      { kind: "moveBy", pageId: page.id, nodeIds, dx: local.x, dy: local.y },
    ],
    resultIds: nodeIds,
  };
}

export function planCopy(
  page: PageState,
  nodeIds: readonly string[],
  delta: Point,
  dropTargetId: string | null,
  createId: () => string,
): DragPlan {
  const idMap = Object.fromEntries(
    nodeIds
      .flatMap((id) => collectSubtreeIds(page, id))
      .map((id): [string, string] => [id, createId()]),
  );
  const cloneIds = nodeIds.flatMap((id) => {
    const cloneId = idMap[id];
    return cloneId === undefined ? [] : [cloneId];
  });
  const local = toLocalDelta(page, dropTargetId, delta);
  return {
    commands: [
      { kind: "duplicate", pageId: page.id, nodeIds, idMap, dx: 0, dy: 0 },
      {
        kind: "reparent",
        pageId: page.id,
        nodeIds: cloneIds,
        parentId: dropTargetId,
        index: null,
      },
      {
        kind: "moveBy",
        pageId: page.id,
        nodeIds: cloneIds,
        dx: local.x,
        dy: local.y,
      },
    ],
    resultIds: cloneIds,
  };
}
