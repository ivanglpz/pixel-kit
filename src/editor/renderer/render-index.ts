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

interface IndexEntry {
  readonly id: string;
  readonly bounds: Bounds;
}

function entriesOf(nodes: readonly RenderNode[]): readonly IndexEntry[] {
  return nodes.map((node) => ({ id: node.id, bounds: nodeBounds(node) }));
}

function groupedCells(
  entries: readonly IndexEntry[],
): Readonly<Record<string, readonly string[]>> {
  const grouped = Object.groupBy(
    entries.flatMap((entry) =>
      cellKeys(entry.bounds).map((key) => ({ key, id: entry.id })),
    ),
    (item) => item.key,
  );
  return Object.fromEntries(
    Object.entries(grouped).map(([key, items]) => [
      key,
      (items ?? []).map((item) => item.id),
    ]),
  );
}

export function buildRenderIndex(
  nodes: Readonly<Record<string, RenderNode>>,
): RenderIndex {
  const entries = entriesOf(Object.values(nodes));
  return {
    boundsById: Object.fromEntries(
      entries.map((entry) => [entry.id, entry.bounds]),
    ),
    cells: groupedCells(entries),
  };
}

function strippedCellsOf(
  index: RenderIndex,
  touchedIds: readonly string[],
  touched: Readonly<Record<string, true>>,
): Readonly<Record<string, readonly string[]>> {
  const staleKeys = touchedIds
    .flatMap((id) => {
      const known = Object.hasOwn(index.boundsById, id)
        ? index.boundsById[id]
        : undefined;
      return known === undefined ? [] : cellKeys(known);
    })
    .filter((key, position, keys) => keys.indexOf(key) === position);
  return {
    ...index.cells,
    ...Object.fromEntries(
      staleKeys.map((key) => [
        key,
        (index.cells[key] ?? []).filter((id) => !Object.hasOwn(touched, id)),
      ]),
    ),
  };
}

function mergedCells(
  stripped: Readonly<Record<string, readonly string[]>>,
  added: Readonly<Record<string, readonly string[]>>,
): Readonly<Record<string, readonly string[]>> {
  return {
    ...stripped,
    ...Object.fromEntries(
      Object.entries(added).map(([key, ids]) => [
        key,
        [
          ...((Object.hasOwn(stripped, key) ? stripped[key] : undefined) ?? []),
          ...ids,
        ],
      ]),
    ),
  };
}

function keptBoundsOf(
  index: RenderIndex,
  removes: readonly string[],
  touched: Readonly<Record<string, true>>,
): Readonly<Record<string, Bounds>> {
  if (removes.length === 0) return index.boundsById;
  return Object.fromEntries(
    Object.entries(index.boundsById).filter(
      ([id]) => !Object.hasOwn(touched, id),
    ),
  );
}

export function updateRenderIndex(
  index: RenderIndex,
  upserts: readonly RenderNode[],
  removes: readonly string[],
): RenderIndex {
  const touchedIds = [...upserts.map((node) => node.id), ...removes];
  const touched: Readonly<Record<string, true>> = Object.fromEntries(
    touchedIds.map((id): [string, true] => [id, true]),
  );
  const entries = entriesOf(upserts);
  return {
    boundsById: {
      ...keptBoundsOf(index, removes, touched),
      ...Object.fromEntries(entries.map((entry) => [entry.id, entry.bounds])),
    },
    cells: mergedCells(
      strippedCellsOf(index, touchedIds, touched),
      groupedCells(entries),
    ),
  };
}

export function queryRenderIndex(index: RenderIndex, rect: Bounds): VisibleIds {
  const ids = [OVERSIZED_CELL, ...cellKeys(rect)].flatMap((key) =>
    Object.hasOwn(index.cells, key) ? (index.cells[key] ?? []) : [],
  );
  return Object.fromEntries(
    ids
      .filter((id) => {
        const bounds = index.boundsById[id];
        return bounds !== undefined && intersectsBounds(bounds, rect);
      })
      .map((id): [string, true] => [id, true]),
  );
}
