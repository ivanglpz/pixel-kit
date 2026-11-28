import { intersectsBounds, type Bounds } from "./bounds";
import type { Surface } from "./surface";
import { tileKey, tileWorldBounds, type TileCoord } from "./tiles";

export interface Tile {
  readonly coord: TileCoord;
  readonly canvas: Surface;
  readonly isStale: boolean;
  readonly lastUsed: number;
}

export interface TileStore {
  readonly get: (coord: TileCoord) => Tile | null;
  readonly put: (coord: TileCoord, canvas: Surface) => void;
  readonly touch: (coords: readonly TileCoord[]) => void;
  readonly all: () => readonly Tile[];
  readonly invalidate: (boundsList: readonly Bounds[]) => void;
  readonly invalidateAll: () => void;
  readonly evict: (limit: number) => void;
  readonly clear: () => void;
}

interface StoreCell {
  tiles: Readonly<Record<string, Tile>>;
  clock: number;
}

export function createTileStore(): TileStore {
  // Único punto mutable del almacén: los tiles por clave y el reloj del LRU.
  const cell: StoreCell = { tiles: {}, clock: 0 };

  const tick = () => {
    cell.clock = cell.clock + 1;
    return cell.clock;
  };

  const get = (coord: TileCoord): Tile | null => {
    const key = tileKey(coord);
    return Object.hasOwn(cell.tiles, key) ? cell.tiles[key] : null;
  };

  const put = (coord: TileCoord, canvas: Surface) => {
    cell.tiles = {
      ...cell.tiles,
      [tileKey(coord)]: { coord, canvas, isStale: false, lastUsed: tick() },
    };
  };

  const touch = (coords: readonly TileCoord[]) => {
    const stamp = tick();
    cell.tiles = {
      ...cell.tiles,
      ...Object.fromEntries(
        coords.flatMap((coord) => {
          const tile = get(coord);
          return tile === null
            ? []
            : [[tileKey(coord), { ...tile, lastUsed: stamp }]];
        }),
      ),
    };
  };

  const markStale = (shouldMark: (tile: Tile) => boolean) => {
    cell.tiles = Object.fromEntries(
      Object.entries(cell.tiles).map(([key, tile]) => [
        key,
        shouldMark(tile) ? { ...tile, isStale: true } : tile,
      ]),
    );
  };

  const invalidate = (boundsList: readonly Bounds[]) =>
    markStale((tile) => {
      const tileBounds = tileWorldBounds(tile.coord);
      return boundsList.some((bounds) => intersectsBounds(tileBounds, bounds));
    });

  const invalidateAll = () => markStale(() => true);

  const evict = (limit: number) => {
    const entries = Object.entries(cell.tiles);
    if (entries.length <= limit) return;
    cell.tiles = Object.fromEntries(
      entries
        .toSorted(([, left], [, right]) => right.lastUsed - left.lastUsed)
        .slice(0, limit),
    );
  };

  const clear = () => {
    cell.tiles = {};
  };

  return {
    get,
    put,
    touch,
    all: () => Object.values(cell.tiles),
    invalidate,
    invalidateAll,
    evict,
    clear,
  };
}
