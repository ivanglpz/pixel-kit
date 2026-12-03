import { intersectsBounds, type Bounds } from "./bounds";
import { createCell, type Cell } from "./cell";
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
  readonly tiles: Readonly<Record<string, Tile>>;
  readonly clock: number;
}

type StoreRef = Cell<StoreCell>;

const BYTES_PER_PIXEL = 4;

function releaseTile(tile: Tile) {
  if (tile.canvas !== null) releaseSurface(tile.canvas);
}

function tileBytes(tile: Tile): number {
  if (tile.canvas === null) return 0;
  return tile.canvas.width * tile.canvas.height * BYTES_PER_PIXEL;
}

function tick(ref: StoreRef): number {
  ref.update((current) => ({ ...current, clock: current.clock + 1 }));
  return ref.get().clock;
}

function getTile(ref: StoreRef, coord: TileCoord): Tile | null {
  const { tiles } = ref.get();
  const key = tileKey(coord);
  return Object.hasOwn(tiles, key) ? (tiles[key] ?? null) : null;
}

function putTile(ref: StoreRef, coord: TileCoord, canvas: Surface | null) {
  const lastUsed = ref.get().clock + 1;
  ref.update((current) => ({
    ...current,
    tiles: {
      ...current.tiles,
      [tileKey(coord)]: { coord, canvas, isStale: false, lastUsed },
    },
  }));
}

function touchTiles(ref: StoreRef, coords: readonly TileCoord[]) {
  const stamp = tick(ref);
  ref.update((current) => ({
    ...current,
    tiles: {
      ...current.tiles,
      ...Object.fromEntries(
        coords.flatMap((coord) => {
          const tile = getTile(ref, coord);
          return tile === null
            ? []
            : [[tileKey(coord), { ...tile, lastUsed: stamp }]];
        }),
      ),
    },
  }));
}

function markStale(ref: StoreRef, shouldMark: (tile: Tile) => boolean) {
  ref.update((current) => ({
    ...current,
    tiles: Object.fromEntries(
      Object.entries(current.tiles).map(([key, tile]) => [
        key,
        shouldMark(tile) ? { ...tile, isStale: true } : tile,
      ]),
    ),
  }));
}

function invalidateTiles(ref: StoreRef, boundsList: readonly Bounds[]) {
  markStale(ref, (tile) => {
    const tileBounds = tileWorldBounds(tile.coord);
    return boundsList.some((bounds) => intersectsBounds(tileBounds, bounds));
  });
}

function keptWithinLimit(
  sorted: readonly (readonly [string, Tile])[],
  limitBytes: number,
) {
  return sorted.reduce<{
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
}

function evictTiles(ref: StoreRef, limitBytes: number) {
  const sorted = Object.entries(ref.get().tiles).toSorted(
    ([, left], [, right]) => right.lastUsed - left.lastUsed,
  );
  const { kept, dropped } = keptWithinLimit(sorted, limitBytes);
  if (dropped.length === 0) return;
  ref.update((current) => ({ ...current, tiles: Object.fromEntries(kept) }));
  dropped.forEach(releaseTile);
}

function retainTierTiles(ref: StoreRef, tier: number) {
  const entries = Object.entries(ref.get().tiles);
  const others = entries.filter(([, tile]) => tile.coord.tier !== tier);
  if (others.length === 0) return;
  ref.update((current) => ({
    ...current,
    tiles: Object.fromEntries(
      entries.filter(([, tile]) => tile.coord.tier === tier),
    ),
  }));
  others.forEach(([, tile]) => releaseTile(tile));
}

function clearTiles(ref: StoreRef) {
  Object.values(ref.get().tiles).forEach(releaseTile);
  ref.update((current) => ({ ...current, tiles: {} }));
}

export function createTileStore(): TileStore {
  const ref = createCell<StoreCell>({ tiles: {}, clock: 0 });
  return {
    get: (coord) => getTile(ref, coord),
    put: (coord, canvas) => putTile(ref, coord, canvas),
    touch: (coords) => touchTiles(ref, coords),
    all: () => Object.values(ref.get().tiles),
    invalidate: (boundsList) => invalidateTiles(ref, boundsList),
    invalidateAll: () => markStale(ref, () => true),
    evict: (limitBytes) => evictTiles(ref, limitBytes),
    retainTier: (tier) => retainTierTiles(ref, tier),
    clear: () => clearTiles(ref),
  };
}
