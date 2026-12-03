import type { OverlayScene } from "../core/interaction/overlay-scene";
import type { SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import {
  changedBounds,
  createIndexCache,
  createStateStore,
  hiddenChangedBounds,
  imageUsersBounds,
  initialState,
  type NodeMap,
  withDiff,
  withFreshLayouts,
  withOverlay,
} from "./canvas-state";
import { exportSourcesOf } from "./export-sources";
import {
  createFontRequester,
  waitForFonts,
  type FontRequester,
} from "./font-requests";
import { drawFrame, paintOverlay, type PaintParts } from "./frame-painter";
import { createScheduler, type Scheduler } from "./frame-scheduler";
import { isFontUsable } from "./fonts";
import { createImageCache } from "./image-cache";
import type { RasterizeRequest, Renderer, RendererSize } from "./protocol";
import { drawRaster, type RasterTarget } from "./raster";
import { createShadowCache } from "./shadow-cache";
import {
  contextOf,
  createSurface,
  surfaceToBlob,
  type Surface,
} from "./surface";
import { createTileStore } from "./tile-store";

export interface CanvasRenderer extends Renderer {
  readonly resize: (size: RendererSize) => void;
  readonly registerIcon: (source: string, bitmap: ImageBitmap | null) => void;
  readonly releaseIcons: (sources: readonly string[]) => void;
  readonly dispose: () => void;
}

interface Pipeline extends PaintParts {
  readonly frame: Scheduler;
  readonly overlayPass: Scheduler;
  readonly fonts: FontRequester;
}

type FaultHandler = (error: unknown) => void;

const IMAGES_READY_TIMEOUT_MS = 30_000;
const FONTS_READY_TIMEOUT_MS = IMAGES_READY_TIMEOUT_MS;

function createExportTarget(
  width: number,
  height: number,
): RasterTarget<Surface> | null {
  const surface = createSurface(width, height);
  const context = contextOf(surface);
  return context === null ? null : { surface, context };
}

function resizeSurfaces(
  content: Surface,
  overlay: Surface,
  size: RendererSize,
) {
  const { width, height, dpr } = size;
  content.width = Math.round(width * dpr);
  content.height = Math.round(height * dpr);
  overlay.width = content.width;
  overlay.height = content.height;
}

function createPipeline(
  content: Surface,
  overlay: Surface,
  size: RendererSize,
  onFault: FaultHandler,
): Pipeline {
  const store = createStateStore(initialState(size));
  const tiles = createTileStore();
  const shadows = createShadowCache();
  const index = createIndexCache();
  const frame = createScheduler(() => drawFrame(pipeline), onFault);
  const overlayPass = createScheduler(() => {
    paintOverlay(pipeline);
    return false;
  }, onFault);
  const images = createImageCache((key) => {
    tiles.invalidate(imageUsersBounds(store.get().nodes, key));
    frame.schedule();
  });
  const fonts = createFontRequester(() => {
    store.set(withFreshLayouts(store.get()));
    shadows.clear();
    tiles.invalidateAll();
    frame.schedule();
  });
  const pipeline: Pipeline = {
    store,
    content,
    overlay,
    images,
    tiles,
    shadows,
    index,
    frame,
    overlayPass,
    fonts,
  };
  return pipeline;
}

function invalidateForDiff(
  pipeline: Pipeline,
  previous: NodeMap,
  diff: SceneDiff,
) {
  const { tiles, shadows } = pipeline;
  if (diff.kind === "reset") {
    tiles.clear();
    shadows.clear();
    return;
  }
  if (diff.rootIds !== null || diff.background !== null) {
    tiles.invalidateAll();
    return;
  }
  tiles.invalidate(changedBounds(previous, diff));
}

function applySceneDiff(pipeline: Pipeline, diff: SceneDiff) {
  const { store, index, fonts, frame } = pipeline;
  const previous = store.get().nodes;
  store.set(withDiff(store.get(), diff));
  if (diff.kind === "reset") index.reset();
  else index.update(diff.upserts, diff.removes);
  fonts.requestNodes(diff.upserts);
  invalidateForDiff(pipeline, previous, diff);
  frame.schedule();
}

function applyViewport(pipeline: Pipeline, viewport: Viewport) {
  pipeline.store.set({ ...pipeline.store.get(), viewport });
  pipeline.frame.schedule();
}

function applyOverlay(pipeline: Pipeline, next: OverlayScene) {
  const { store, tiles, fonts, frame, overlayPass } = pipeline;
  const before = store.get();
  store.set(withOverlay(before, next));
  if (next.preview !== null) fonts.requestNodes(next.preview.nodes);
  const after = store.get();
  if (before.hidden !== after.hidden) {
    tiles.invalidate(
      hiddenChangedBounds(before.nodes, before.hidden, after.hidden),
    );
    frame.schedule();
  }
  overlayPass.schedule();
}

function resizePipeline(pipeline: Pipeline, size: RendererSize) {
  pipeline.store.set({ ...pipeline.store.get(), size });
  resizeSurfaces(pipeline.content, pipeline.overlay, size);
  pipeline.frame.schedule();
}

async function exportBlob(
  pipeline: Pipeline,
  request: RasterizeRequest,
): Promise<Blob> {
  const { store, images, fonts } = pipeline;
  const sources = exportSourcesOf(store.get().nodes, request.rootIds);
  const loadable = [...sources.images, ...sources.icons];
  sources.images.forEach((src) => images.request(src));
  fonts.requestFaces(sources.fontFaces);
  await Promise.all([
    images.settle(loadable, IMAGES_READY_TIMEOUT_MS),
    waitForFonts(sources.fontFaces, FONTS_READY_TIMEOUT_MS),
  ]);

  images.touch(loadable);

  const outcome = drawRaster({
    nodes: store.get().nodes,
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
}

function disposePipeline(pipeline: Pipeline) {
  pipeline.fonts.stop();
  pipeline.frame.cancel();
  pipeline.overlayPass.cancel();
  pipeline.tiles.clear();
  pipeline.shadows.clear();
  pipeline.images.dispose();
}

export function createCanvasRenderer(
  content: Surface,
  overlay: Surface,
  size: RendererSize,
  onFault: FaultHandler,
): CanvasRenderer {
  const pipeline = createPipeline(content, overlay, size, onFault);
  resizeSurfaces(content, overlay, size);
  pipeline.frame.schedule();

  return {
    applyDiff: (diff) => applySceneDiff(pipeline, diff),
    setViewport: (viewport) => applyViewport(pipeline, viewport),
    setOverlay: (next) => applyOverlay(pipeline, next),
    rasterize: (request) => exportBlob(pipeline, request),
    resize: (next) => resizePipeline(pipeline, next),
    registerIcon: (source, bitmap) => pipeline.images.put(source, bitmap),
    releaseIcons: (sources) => pipeline.images.release(sources),
    dispose: () => disposePipeline(pipeline),
  };
}
