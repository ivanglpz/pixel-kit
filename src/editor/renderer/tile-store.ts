import { intersectsBounds, type Bounds } from "./bounds";
import { releaseSurface, type Surface } from "./surface";
import { tileKey, tileWorldBounds, type TileCoord } from "./tiles";

export interface Tile {
  readonly coord: TileCoord;
  readonly canvas: Surface | null;
  readonly isStale: boolean;
  readonly lastUsed: number;
}

export interface TileStore {
  readonly get: (coord: TileCoord) => Tile | null;
  readonly put: (coord: TileCoord, canvas: Surface | null) => void;
  readonly touch: (coords: readonly TileCoord[]) => void;
  readonly all: () => readonly Tile[];
  readonly invalidate: (boundsList: readonly Bounds[]) => void;
  readonly invalidateAll: () => void;
  readonly evict: (limitBytes: number) => void;
  readonly retainTier: (tier: number) => void;
  readonly clear: () => void;
}

interface StoreCell {
  tiles: Readonly<Record<string, Tile>>;
  clock: number;
}

const BYTES_PER_PIXEL = 4;

function releaseTile(tile: Tile) {
  if (tile.canvas !== null) releaseSurface(tile.canvas);
}

function tileBytes(tile: Tile): number {
  if (tile.canvas === null) return 0;
  return tile.canvas.width * tile.canvas.height * BYTES_PER_PIXEL;
}

export function createTileStore(): TileStore {
  const cell: { current: StoreCell } = { current: { tiles: {}, clock: 0 } };

  const tick = () => {
    cell.current = { ...cell.current, clock: cell.current.clock + 1 };
    return cell.current.clock;
  };

  const get = (coord: TileCoord): Tile | null => {
    const key = tileKey(coord);
    return Object.hasOwn(cell.current.tiles, key)
      ? (cell.current.tiles[key] ?? null)
      : null;
  };

  const put = (coord: TileCoord, canvas: Surface | null) => {
    cell.current = {
      ...cell.current,
      tiles: {
        ...cell.current.tiles,
        [tileKey(coord)]: { coord, canvas, isStale: false, lastUsed: tick() },
      },
    };
  };

  const touch = (coords: readonly TileCoord[]) => {
    const stamp = tick();
    cell.current = {
      ...cell.current,
      tiles: {
        ...cell.current.tiles,
        ...Object.fromEntries(
          coords.flatMap((coord) => {
            const tile = get(coord);
            return tile === null
              ? []
              : [[tileKey(coord), { ...tile, lastUsed: stamp }]];
          }),
        ),
      },
    };
  };

  const markStale = (shouldMark: (tile: Tile) => boolean) => {
    cell.current = {
      ...cell.current,
      tiles: Object.fromEntries(
        Object.entries(cell.current.tiles).map(([key, tile]) => [
          key,
          shouldMark(tile) ? { ...tile, isStale: true } : tile,
        ]),
      ),
    };
  };

  const invalidate = (boundsList: readonly Bounds[]) =>
    markStale((tile) => {
      const tileBounds = tileWorldBounds(tile.coord);
      return boundsList.some((bounds) => intersectsBounds(tileBounds, bounds));
    });

  const invalidateAll = () => markStale(() => true);

  const evict = (limitBytes: number) => {
    const sorted = Object.entries(cell.current.tiles).toSorted(
      ([, left], [, right]) => right.lastUsed - left.lastUsed,
    );
    const { kept, dropped } = sorted.reduce<{
      readonly kept: readonly (readonly [string, Tile])[];
      readonly dropped: readonly Tile[];
      readonly bytes: number;
    }>(
      (state, entry) =>
        state.bytes + tileBytes(entry[1]) > limitBytes
          ? { ...state, dropped: [...state.dropped, entry[1]] }
          : {
              ...state,
              kept: [...state.kept, entry],
              bytes: state.bytes + tileBytes(entry[1]),
            },
      { kept: [], dropped: [], bytes: 0 },
    );
    if (dropped.length === 0) return;
    cell.current = { ...cell.current, tiles: Object.fromEntries(kept) };
    dropped.forEach(releaseTile);
  };

  const retainTier = (tier: number) => {
    const entries = Object.entries(cell.current.tiles);
    const others = entries.filter(([, tile]) => tile.coord.tier !== tier);
    if (others.length === 0) return;
    cell.current = {
      ...cell.current,
      tiles: Object.fromEntries(
        entries.filter(([, tile]) => tile.coord.tier === tier),
      ),
    };
    others.forEach(([, tile]) => releaseTile(tile));
  };

  const clear = () => {
    Object.values(cell.current.tiles).forEach(releaseTile);
    cell.current = { ...cell.current, tiles: {} };
  };

  return {
    get,
    put,
    touch,
    all: () => Object.values(cell.current.tiles),
    invalidate,
    invalidateAll,
    evict,
    retainTier,
    clear,
  };
}
