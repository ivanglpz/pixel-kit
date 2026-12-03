import { multiplyMatrix, type Matrix } from "../core/matrix";
import type { IndexCache, NodeMap, StateStore } from "./canvas-state";
import type { DrawEnv } from "./draw/env";
import { drawScene } from "./draw";
import { drawOverlay, viewMatrix } from "./draw/overlay";
import { isFontUsable } from "./fonts";
import type { ImageCache } from "./image-cache";
import { queryRenderIndex, type VisibleIds } from "./render-index";
import type { ShadowCache } from "./shadow-cache";
import {
  contextOf,
  createSurface,
  fillSurface,
  releaseSurface,
  resetAlpha,
  type Surface,
  type SurfaceContext,
} from "./surface";
import type { Tile, TileStore } from "./tile-store";
import {
  TILE_SIZE,
  tierFor,
  tileBaseMatrix,
  tileDeviceRect,
  tileWorldBounds,
  visibleTiles,
  type TileCoord,
} from "./tiles";

export interface PaintParts {
  readonly store: StateStore;
  readonly content: Surface;
  readonly overlay: Surface;
  readonly images: ImageCache;
  readonly tiles: TileStore;
  readonly shadows: ShadowCache;
  readonly index: IndexCache;
}

const FRAME_BUDGET_MS = 8;
const TILE_BYTES = TILE_SIZE * TILE_SIZE * 4;
const EVICT_MARGIN = 1.5;

function isOutdated(tile: Tile | null): boolean {
  return tile === null || tile.isStale;
}

function rasterizeWithin(
  coords: readonly TileCoord[],
  deadline: number,
  rasterize: (coord: TileCoord) => void,
): readonly TileCoord[] {
  const [next, ...rest] = coords;
  if (next === undefined) return [];
  rasterize(next);
  if (performance.now() >= deadline) return rest;
  return rasterizeWithin(rest, deadline, rasterize);
}

function createEnv(
  parts: PaintParts,
  context: SurfaceContext,
  base: Matrix,
  visible: VisibleIds | null,
  shadowCache: ShadowCache | null,
  hidden: VisibleIds | null,
): DrawEnv {
  const state = parts.store.get();
  return {
    ctx: context,
    nodes: state.nodes,
    base,
    deviceScale: Math.hypot(base[0], base[1]),
    images: parts.images,
    visible,
    hidden,
    shadows: shadowCache,
    isShadowEnabled: true,
    shadowShift: 0,
    layouts: state.layouts,
    isFontReady: isFontUsable,
  };
}

function imageKeysOf(nodes: NodeMap, visible: VisibleIds): readonly string[] {
  return Object.keys(visible).flatMap((id) => {
    const node = nodes[id];
    if (node === undefined) return [];
    if (node.kind === "IMAGE") return [node.src];
    if (node.kind === "ICON") return [node.source];
    return [];
  });
}

function rasterizeTile(parts: PaintParts, coord: TileCoord) {
  const { store, tiles, images, shadows, index } = parts;
  const state = store.get();
  const current = tiles.get(coord)?.canvas ?? null;
  const visible = queryRenderIndex(
    index.get(state.nodes),
    tileWorldBounds(coord),
  );
  if (Object.keys(visible).length === 0) {
    if (current !== null) releaseSurface(current);
    tiles.put(coord, null);
    return;
  }
  const canvas = current ?? createSurface(TILE_SIZE, TILE_SIZE);
  const context = contextOf(canvas);
  if (context === null) return;
  fillSurface(context, state.background, TILE_SIZE, TILE_SIZE);
  images.touch(imageKeysOf(state.nodes, visible));
  shadows.touch(Object.keys(visible));
  drawScene(
    createEnv(
      parts,
      context,
      tileBaseMatrix(coord),
      visible,
      shadows,
      state.hidden,
    ),
    state.rootIds,
  );
  tiles.put(coord, canvas);
}

function drawTile(parts: PaintParts, context: SurfaceContext, tile: Tile) {
  if (tile.canvas === null) return;
  const { viewport, size } = parts.store.get();
  const rect = tileDeviceRect(tile.coord, viewport, size.dpr);
  const isOutside =
    rect.x >= parts.content.width ||
    rect.y >= parts.content.height ||
    rect.x + rect.width <= 0 ||
    rect.y + rect.height <= 0;
  if (isOutside) return;
  context.drawImage(tile.canvas, rect.x, rect.y, rect.width, rect.height);
}

function composeTiles(
  parts: PaintParts,
  context: SurfaceContext,
  wanted: readonly TileCoord[],
  tier: number,
  hasGaps: boolean,
) {
  const { content, tiles } = parts;
  fillSurface(
    context,
    parts.store.get().background,
    content.width,
    content.height,
  );
  if (hasGaps) {
    tiles
      .all()
      .filter((tile) => tile.coord.tier !== tier)
      .toSorted(
        (left, right) =>
          Math.abs(right.coord.tier - tier) - Math.abs(left.coord.tier - tier),
      )
      .forEach((tile) => drawTile(parts, context, tile));
  }
  wanted.forEach((coord) => {
    const tile = tiles.get(coord);
    if (tile !== null) drawTile(parts, context, tile);
  });
}

function paintDragged(parts: PaintParts, context: SurfaceContext) {
  const { overlay, viewport, size } = parts.store.get();
  const { dragged } = overlay;
  if (dragged === null) return;
  resetAlpha(context);
  const base = multiplyMatrix(viewMatrix(viewport, size.dpr), [
    1,
    0,
    0,
    1,
    dragged.dx,
    dragged.dy,
  ]);
  drawScene(createEnv(parts, context, base, null, null, null), dragged.ids);
}

function paintPreview(parts: PaintParts, context: SurfaceContext) {
  const { overlay, viewport, size, previewNodes } = parts.store.get();
  const { preview } = overlay;
  if (preview === null) return;
  resetAlpha(context);
  const base = viewMatrix(viewport, size.dpr);
  drawScene(
    {
      ...createEnv(parts, context, base, null, null, null),
      nodes: previewNodes,
    },
    preview.ids,
  );
}

export function paintOverlay(parts: PaintParts) {
  const context = contextOf(parts.overlay);
  if (context === null) return;
  const { overlay, viewport, size } = parts.store.get();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, parts.overlay.width, parts.overlay.height);
  paintDragged(parts, context);
  paintPreview(parts, context);
  drawOverlay(context, overlay, viewport, size.dpr);
}

export function drawFrame(parts: PaintParts): boolean {
  const deadline = performance.now() + FRAME_BUDGET_MS;
  const context = contextOf(parts.content);
  if (context === null) return false;
  const { store, tiles, images, shadows } = parts;
  const { viewport, size } = store.get();
  const tier = tierFor(viewport.scale.x * size.dpr);
  const wanted = visibleTiles(viewport, size, tier);
  const remaining = rasterizeWithin(
    wanted.filter((coord) => isOutdated(tiles.get(coord))),
    deadline,
    (coord) => rasterizeTile(parts, coord),
  );
  const hasGaps = wanted.some((coord) => tiles.get(coord) === null);
  composeTiles(parts, context, wanted, tier, hasGaps);
  tiles.touch(wanted);
  images.endFrame();
  shadows.endFrame();
  if (!hasGaps && remaining.length === 0) tiles.retainTier(tier);
  tiles.evict(Math.ceil(wanted.length * EVICT_MARGIN) * TILE_BYTES);
  paintOverlay(parts);
  return remaining.length > 0;
}
