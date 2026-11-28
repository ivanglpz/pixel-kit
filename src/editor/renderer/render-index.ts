import type { RenderNode } from "../core/scene";
import { intersectsBounds, nodeBounds, type Bounds } from "./bounds";

export interface RenderIndex {
  readonly boundsById: Readonly<Record<string, Bounds>>;
  readonly cells: Readonly<Record<string, readonly string[]>>;
}

export type VisibleIds = Readonly<Record<string, true>>;

const CELL_SIZE = 512;
const MAX_CELLS_PER_NODE = 256;
const OVERSIZED_CELL = "*";

function cellKeys(bounds: Bounds): readonly string[] {
  const firstX = Math.floor(bounds.left / CELL_SIZE);
  const lastX = Math.floor(bounds.right / CELL_SIZE);
  const firstY = Math.floor(bounds.top / CELL_SIZE);
  const lastY = Math.floor(bounds.bottom / CELL_SIZE);
  const count = (lastX - firstX + 1) * (lastY - firstY + 1);
  if (!(count <= MAX_CELLS_PER_NODE)) return [OVERSIZED_CELL];
  return Array.from({ length: lastX - firstX + 1 }, (_, offsetX) =>
    Array.from(
      { length: lastY - firstY + 1 },
      (_, offsetY) => `${firstX + offsetX}:${firstY + offsetY}`,
    ),
  ).flat();
}

export function buildRenderIndex(
  nodes: Readonly<Record<string, RenderNode>>,
): RenderIndex {
  const entries = Object.values(nodes).map((node) => ({
    id: node.id,
    bounds: nodeBounds(node),
  }));
  const grouped = Object.groupBy(
    entries.flatMap((entry) =>
      cellKeys(entry.bounds).map((key) => ({ key, id: entry.id })),
    ),
    (item) => item.key,
  );
  return {
    boundsById: Object.fromEntries(
      entries.map((entry) => [entry.id, entry.bounds]),
    ),
    cells: Object.fromEntries(
      Object.entries(grouped).map(([key, items]) => [
        key,
        (items ?? []).map((item) => item.id),
      ]),
    ),
  };
}

export function queryRenderIndex(index: RenderIndex, rect: Bounds): VisibleIds {
  const ids = [OVERSIZED_CELL, ...cellKeys(rect)].flatMap((key) =>
    Object.hasOwn(index.cells, key) ? index.cells[key] : [],
  );
  return Object.fromEntries(
    ids
      .filter((id) => intersectsBounds(index.boundsById[id], rect))
      .map((id): [string, true] => [id, true]),
  );
}
