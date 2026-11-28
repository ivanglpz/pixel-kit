import type { RenderNode, SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import type { RasterizeRequest, Renderer, RendererSize } from "./protocol";

export interface CanvasRenderer extends Renderer {
  readonly resize: (size: RendererSize) => void;
  readonly registerIcon: (source: string, bitmap: ImageBitmap | null) => void;
  readonly dispose: () => void;
}

interface RendererCell {
  size: RendererSize;
  viewport: Viewport;
  background: string;
  rootIds: readonly string[];
  nodes: Readonly<Record<string, RenderNode>>;
  isFrameScheduled: boolean;
  frameHandle: number;
}

const INITIAL_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

function requestFrame(callback: () => void): number {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(callback);
  }
  return setTimeout(callback, 16) as unknown as number;
}

function cancelFrame(handle: number) {
  if (typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(handle);
    return;
  }
  clearTimeout(handle);
}

function removeNodes(
  nodes: Readonly<Record<string, RenderNode>>,
  removes: readonly string[],
): Readonly<Record<string, RenderNode>> {
  return Object.fromEntries(
    Object.entries(nodes).filter(([id]) => !removes.includes(id)),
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

export function createCanvasRenderer(
  content: OffscreenCanvas,
  overlay: OffscreenCanvas,
  size: RendererSize,
): CanvasRenderer {
  // Único punto mutable del renderer: la escena espejo, el viewport y el frame pendiente.
  const cell: RendererCell = {
    size,
    viewport: INITIAL_VIEWPORT,
    background: "#ffffff",
    rootIds: [],
    nodes: {},
    isFrameScheduled: false,
    frameHandle: 0,
  };

  const resizeCanvases = () => {
    const { width, height, dpr } = cell.size;
    content.width = Math.round(width * dpr);
    content.height = Math.round(height * dpr);
    overlay.width = content.width;
    overlay.height = content.height;
  };

  const drawFrame = () => {
    cell.isFrameScheduled = false;
    const context = content.getContext("2d");
    if (context === null) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = cell.background;
    context.fillRect(0, 0, content.width, content.height);
    const overlayContext = overlay.getContext("2d");
    if (overlayContext === null) return;
    overlayContext.clearRect(0, 0, overlay.width, overlay.height);
  };

  const scheduleFrame = () => {
    if (cell.isFrameScheduled) return;
    cell.isFrameScheduled = true;
    cell.frameHandle = requestFrame(drawFrame);
  };

  resizeCanvases();
  scheduleFrame();

  const applyDiff = (diff: SceneDiff) => {
    const base = diff.kind === "reset" ? {} : cell.nodes;
    cell.nodes = mergeNodes(removeNodes(base, diff.removes), diff.upserts);
    cell.rootIds = diff.rootIds ?? cell.rootIds;
    cell.background = diff.background ?? cell.background;
    scheduleFrame();
  };

  const setViewport = (viewport: Viewport) => {
    cell.viewport = viewport;
    scheduleFrame();
  };

  const resize = (next: RendererSize) => {
    cell.size = next;
    resizeCanvases();
    scheduleFrame();
  };

  const registerIcon = () => scheduleFrame();

  const rasterize = (request: RasterizeRequest): Promise<Blob> =>
    Promise.reject(
      new Error(`Nothing to export for ${request.rootIds.length} roots`),
    );

  const dispose = () => {
    cancelFrame(cell.frameHandle);
    cell.isFrameScheduled = false;
  };

  return {
    applyDiff,
    setViewport,
    rasterize,
    resize,
    registerIcon,
    dispose,
  };
}
