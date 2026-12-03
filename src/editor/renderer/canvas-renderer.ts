import {
  EMPTY_OVERLAY,
  type OverlayScene,
} from "../core/interaction/overlay-scene";
import { multiplyMatrix, type Matrix } from "../core/matrix";
import type { RenderNode, SceneDiff, TextRenderNode } from "../core/scene";
import type { Viewport } from "../core/types";
import { nodeBounds, type Bounds } from "./bounds";
import type { DrawEnv } from "./draw/env";
import { drawScene } from "./draw";
import { drawOverlay, viewMatrix } from "./draw/overlay";
import type { FontFaceRequest } from "../core/fonts/types";
import { exportSourcesOf, fontSourcesOf } from "./export-sources";
import { hasSameIds, hiddenIdsOf } from "./hidden";
import { fontFaceKey, isFontUsable, loadFontFaces } from "./fonts";
import { createImageCache } from "./image-cache";
import type { RasterizeRequest, Renderer, RendererSize } from "./protocol";
import { drawRaster, type RasterTarget } from "./raster";
import {
  buildRenderIndex,
  queryRenderIndex,
  type RenderIndex,
  updateRenderIndex,
  type VisibleIds,
} from "./render-index";
import { createShadowCache, type ShadowCache } from "./shadow-cache";
import {
  contextOf,
  createSurface,
  releaseSurface,
  surfaceToBlob,
  type Surface,
  type SurfaceContext,
} from "./surface";
import type { TextLine } from "./text-layout";
import { createTileStore, type Tile } from "./tile-store";
import {
  TILE_SIZE,
  tierFor,
  tileBaseMatrix,
  tileDeviceRect,
  tileWorldBounds,
  visibleTiles,
  type TileCoord,
} from "./tiles";

export interface CanvasRenderer extends Renderer {
  readonly resize: (size: RendererSize) => void;
  readonly registerIcon: (source: string, bitmap: ImageBitmap | null) => void;
  readonly releaseIcons: (sources: readonly string[]) => void;
  readonly dispose: () => void;
}

interface RendererCell {
  size: RendererSize;
  viewport: Viewport;
  overlay: OverlayScene;
  hidden: VisibleIds | null;
  previewNodes: Readonly<Record<string, RenderNode>>;
  background: string;
  rootIds: readonly string[];
  nodes: Readonly<Record<string, RenderNode>>;
  index: RenderIndex | null;
  layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
  isFrameScheduled: boolean;
  frameHandle: number;
  isOverlayScheduled: boolean;
  overlayHandle: number;
  requestedFaces: Readonly<Record<string, true>>;
  isDisposed: boolean;
}

const FRAME_BUDGET_MS = 8;
const TILE_BYTES = TILE_SIZE * TILE_SIZE * 4;
const EVICT_MARGIN = 1.5;
const IMAGES_READY_TIMEOUT_MS = 30_000;
const FONTS_READY_TIMEOUT_MS = IMAGES_READY_TIMEOUT_MS;

const INITIAL_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

function requestFrame(callback: () => void): number {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(callback);
  }
  return self.setTimeout(callback, 16);
}

function cancelFrame(handle: number) {
  if (typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(handle);
    return;
  }
  self.clearTimeout(handle);
}

function removeNodes(
  nodes: Readonly<Record<string, RenderNode>>,
  removes: readonly string[],
): Readonly<Record<string, RenderNode>> {
  if (removes.length === 0) return nodes;
  const removed: Readonly<Record<string, true>> = Object.fromEntries(
    removes.map((id): [string, true] => [id, true]),
  );
  return Object.fromEntries(
    Object.entries(nodes).filter(([id]) => !Object.hasOwn(removed, id)),
  );
}

function mergeNodes(
  nodes: Readonly<Record<string, RenderNode>>,
  upserts: readonly RenderNode[],
): Readonly<Record<string, RenderNode>> {
  return {
    ...nodes,
    ...Object.fromEntries(upserts.map((node) => [node.id, node])),
  };
}

function createExportTarget(
  width: number,
  height: number,
): RasterTarget<Surface> | null {
  const surface = createSurface(width, height);
  const context = contextOf(surface);
  return context === null ? null : { surface, context };
}

function waitForFonts(
  faces: readonly FontFaceRequest[],
  timeoutMs: number,
): Promise<void> {
  if (faces.length === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = self.setTimeout(resolve, timeoutMs);
    void loadFontFaces(faces).then(() => {
      self.clearTimeout(timer);
      resolve();
    });
  });
}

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

function changedBounds(
  previous: Readonly<Record<string, RenderNode>>,
  diff: SceneDiff,
): readonly Bounds[] {
  const previousBounds = [
    ...diff.upserts.map((node) => node.id),
    ...diff.removes,
  ].flatMap((id) => {
    const node = Object.hasOwn(previous, id) ? previous[id] : undefined;
    return node === undefined ? [] : [nodeBounds(node)];
  });
  return [...diff.upserts.map(nodeBounds), ...previousBounds];
}

export function createCanvasRenderer(
  content: Surface,
  overlay: Surface,
  size: RendererSize,
  onFault: (error: unknown) => void,
): CanvasRenderer {
  const cell: RendererCell = {
    size,
    viewport: INITIAL_VIEWPORT,
    overlay: EMPTY_OVERLAY,
    hidden: null,
    previewNodes: {},
    background: "#ffffff",
    rootIds: [],
    nodes: {},
    index: null,
    layouts: new WeakMap(),
    isFrameScheduled: false,
    frameHandle: 0,
    isOverlayScheduled: false,
    overlayHandle: 0,
    requestedFaces: {},
    isDisposed: false,
  };

  const tiles = createTileStore();
  const shadows = createShadowCache();

  const resizeCanvases = () => {
    const { width, height, dpr } = cell.size;
    content.width = Math.round(width * dpr);
    content.height = Math.round(height * dpr);
    overlay.width = content.width;
    overlay.height = content.height;
  };

  const invalidateImage = (key: string) => {
    const users = Object.values(cell.nodes).filter(
      (node) =>
        (node.kind === "IMAGE" && node.src === key) ||
        (node.kind === "ICON" && node.source === key),
    );
    tiles.invalidate(users.map(nodeBounds));
    scheduleFrame();
  };

  const images = createImageCache(invalidateImage);

  const getIndex = (): RenderIndex => {
    if (cell.index !== null) return cell.index;
    const index = buildRenderIndex(cell.nodes);
    cell.index = index;
    return index;
  };

  const createEnv = (
    context: SurfaceContext,
    base: Matrix,
    visible: VisibleIds | null,
    shadowCache: ShadowCache | null,
    hidden: VisibleIds | null,
  ): DrawEnv => ({
    ctx: context,
    nodes: cell.nodes,
    base,
    deviceScale: Math.hypot(base[0], base[1]),
    images,
    visible,
    hidden,
    shadows: shadowCache,
    isShadowEnabled: true,
    shadowShift: 0,
    layouts: cell.layouts,
    isFontReady: isFontUsable,
  });

  const imageKeysOf = (visible: VisibleIds): readonly string[] =>
    Object.keys(visible).flatMap((id) => {
      const node = cell.nodes[id];
      if (node === undefined) return [];
      if (node.kind === "IMAGE") return [node.src];
      if (node.kind === "ICON") return [node.source];
      return [];
    });

  const rasterizeTile = (coord: TileCoord) => {
    const current = tiles.get(coord)?.canvas ?? null;
    const visible = queryRenderIndex(getIndex(), tileWorldBounds(coord));
    if (Object.keys(visible).length === 0) {
      if (current !== null) releaseSurface(current);
      tiles.put(coord, null);
      return;
    }
    const canvas = current ?? createSurface(TILE_SIZE, TILE_SIZE);
    const context = contextOf(canvas);
    if (context === null) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = cell.background;
    context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    images.touch(imageKeysOf(visible));
    shadows.touch(Object.keys(visible));
    drawScene(
      createEnv(context, tileBaseMatrix(coord), visible, shadows, cell.hidden),
      cell.rootIds,
    );
    tiles.put(coord, canvas);
  };

  const drawTile = (context: SurfaceContext, tile: Tile) => {
    if (tile.canvas === null) return;
    const rect = tileDeviceRect(tile.coord, cell.viewport, cell.size.dpr);
    const isOutside =
      rect.x >= content.width ||
      rect.y >= content.height ||
      rect.x + rect.width <= 0 ||
      rect.y + rect.height <= 0;
    if (isOutside) return;
    context.drawImage(tile.canvas, rect.x, rect.y, rect.width, rect.height);
  };

  const compose = (
    context: SurfaceContext,
    wanted: readonly TileCoord[],
    tier: number,
    hasGaps: boolean,
  ) => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = cell.background;
    context.fillRect(0, 0, content.width, content.height);
    if (hasGaps) {
      tiles
        .all()
        .filter((tile) => tile.coord.tier !== tier)
        .toSorted(
          (left, right) =>
            Math.abs(right.coord.tier - tier) -
            Math.abs(left.coord.tier - tier),
        )
        .forEach((tile) => drawTile(context, tile));
    }
    wanted.forEach((coord) => {
      const tile = tiles.get(coord);
      if (tile !== null) drawTile(context, tile);
    });
  };

  const paintDragged = (context: SurfaceContext) => {
    const { dragged } = cell.overlay;
    if (dragged === null) return;
    context.globalAlpha = 1;
    const base = multiplyMatrix(viewMatrix(cell.viewport, cell.size.dpr), [
      1,
      0,
      0,
      1,
      dragged.dx,
      dragged.dy,
    ]);
    drawScene(createEnv(context, base, null, null, null), dragged.ids);
  };

  const paintPreview = (context: SurfaceContext) => {
    const { preview } = cell.overlay;
    if (preview === null) return;
    context.globalAlpha = 1;
    drawScene(
      {
        ...createEnv(
          context,
          viewMatrix(cell.viewport, cell.size.dpr),
          null,
          null,
          null,
        ),
        nodes: cell.previewNodes,
      },
      preview.ids,
    );
  };

  const paintOverlay = () => {
    const context = contextOf(overlay);
    if (context === null) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, overlay.width, overlay.height);
    paintDragged(context);
    paintPreview(context);
    drawOverlay(context, cell.overlay, cell.viewport, cell.size.dpr);
  };

  const drawFrame = () => {
    cell.isFrameScheduled = false;
    const deadline = performance.now() + FRAME_BUDGET_MS;
    const context = contextOf(content);
    if (context === null) return;

    const tier = tierFor(cell.viewport.scale.x * cell.size.dpr);
    const wanted = visibleTiles(cell.viewport, cell.size, tier);
    const remaining = rasterizeWithin(
      wanted.filter((coord) => isOutdated(tiles.get(coord))),
      deadline,
      rasterizeTile,
    );
    const hasGaps = wanted.some((coord) => tiles.get(coord) === null);
    compose(context, wanted, tier, hasGaps);
    tiles.touch(wanted);
    images.endFrame();
    shadows.endFrame();
    if (!hasGaps && remaining.length === 0) tiles.retainTier(tier);
    tiles.evict(Math.ceil(wanted.length * EVICT_MARGIN) * TILE_BYTES);

    paintOverlay();
    if (remaining.length > 0) scheduleFrame();
  };

  const runFrame = () => {
    try {
      drawFrame();
    } catch (error) {
      onFault(error);
    }
  };

  const scheduleFrame = () => {
    if (cell.isFrameScheduled) return;
    cell.isFrameScheduled = true;
    cell.frameHandle = requestFrame(runFrame);
  };

  const runOverlay = () => {
    cell.isOverlayScheduled = false;
    try {
      paintOverlay();
    } catch (error) {
      onFault(error);
    }
  };

  const scheduleOverlay = () => {
    if (cell.isOverlayScheduled) return;
    cell.isOverlayScheduled = true;
    cell.overlayHandle = requestFrame(runOverlay);
  };

  const forgetFaces = (faces: readonly FontFaceRequest[]) => {
    const failed = new Set(faces.map(fontFaceKey));
    cell.requestedFaces = Object.fromEntries(
      Object.entries(cell.requestedFaces).filter(([key]) => !failed.has(key)),
    );
  };

  const requestFaces = (requests: readonly FontFaceRequest[]) => {
    const faces = requests.filter(
      (face) => !Object.hasOwn(cell.requestedFaces, fontFaceKey(face)),
    );
    if (faces.length === 0) return;
    cell.requestedFaces = {
      ...cell.requestedFaces,
      ...Object.fromEntries(
        faces.map((face): [string, true] => [fontFaceKey(face), true]),
      ),
    };
    void loadFontFaces(faces).then((failed) => {
      if (cell.isDisposed) return;
      forgetFaces(failed);
      if (failed.length === faces.length) return;
      cell.layouts = new WeakMap();
      shadows.clear();
      tiles.invalidateAll();
      scheduleFrame();
    });
  };

  const requestFonts = (nodes: readonly RenderNode[]) =>
    requestFaces(fontSourcesOf(nodes).fontFaces);

  resizeCanvases();
  scheduleFrame();

  const applyDiff = (diff: SceneDiff) => {
    const previous = cell.nodes;
    const base = diff.kind === "reset" ? {} : previous;
    cell.nodes = mergeNodes(removeNodes(base, diff.removes), diff.upserts);
    cell.index =
      diff.kind === "reset" || cell.index === null
        ? null
        : updateRenderIndex(cell.index, diff.upserts, diff.removes);
    cell.rootIds = diff.rootIds ?? cell.rootIds;
    cell.background = diff.background ?? cell.background;
    requestFonts(diff.upserts);

    if (diff.kind === "reset") {
      tiles.clear();
      shadows.clear();
    } else if (diff.rootIds !== null || diff.background !== null) {
      tiles.invalidateAll();
    } else {
      tiles.invalidate(changedBounds(previous, diff));
    }
    scheduleFrame();
  };

  const setViewport = (viewport: Viewport) => {
    cell.viewport = viewport;
    scheduleFrame();
  };

  const setOverlay = (next: OverlayScene) => {
    cell.overlay = next;
    if (next.preview !== null) requestFonts(next.preview.nodes);
    cell.previewNodes =
      next.preview === null
        ? {}
        : {
            ...cell.nodes,
            ...Object.fromEntries(
              next.preview.nodes.map((node) => [node.id, node]),
            ),
          };
    const hidden = hiddenIdsOf(cell.nodes, next);
    if (!hasSameIds(cell.hidden, hidden)) {
      const changedNodes = [
        ...Object.keys(cell.hidden ?? {}),
        ...Object.keys(hidden ?? {}),
      ].flatMap((id) => {
        const node = Object.hasOwn(cell.nodes, id) ? cell.nodes[id] : undefined;
        return node === undefined ? [] : [node];
      });
      tiles.invalidate(changedNodes.map(nodeBounds));
      cell.hidden = hidden;
      scheduleFrame();
    }
    scheduleOverlay();
  };

  const resize = (next: RendererSize) => {
    cell.size = next;
    resizeCanvases();
    scheduleFrame();
  };

  const registerIcon = (source: string, bitmap: ImageBitmap | null) =>
    images.put(source, bitmap);

  const releaseIcons = (sources: readonly string[]) => images.release(sources);

  const rasterize = async (request: RasterizeRequest): Promise<Blob> => {
    const sources = exportSourcesOf(cell.nodes, request.rootIds);
    sources.images.forEach((src) => images.request(src));
    requestFaces(sources.fontFaces);
    await Promise.all([
      images.settle(
        [...sources.images, ...sources.icons],
        IMAGES_READY_TIMEOUT_MS,
      ),
      waitForFonts(sources.fontFaces, FONTS_READY_TIMEOUT_MS),
    ]);

    images.touch([...sources.images, ...sources.icons]);

    const outcome = drawRaster({
      nodes: cell.nodes,
      images,
      layouts: new WeakMap(),
      isFontReady: isFontUsable,
      request,
      background: null,
      createTarget: createExportTarget,
    });
    if (outcome.kind === "empty") throw new Error("There is nothing to export");
    if (outcome.kind === "unavailable") {
      throw new Error("The export canvas is unavailable");
    }
    return surfaceToBlob(outcome.surface);
  };

  const dispose = () => {
    cell.isDisposed = true;
    cancelFrame(cell.frameHandle);
    cancelFrame(cell.overlayHandle);
    cell.isFrameScheduled = false;
    cell.isOverlayScheduled = false;
    tiles.clear();
    shadows.clear();
    images.dispose();
  };

  return {
    applyDiff,
    setViewport,
    setOverlay,
    rasterize,
    resize,
    registerIcon,
    releaseIcons,
    dispose,
  };
}
