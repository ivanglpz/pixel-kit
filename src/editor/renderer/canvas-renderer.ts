import type { Matrix } from "../core/matrix";
import type { RenderNode, SceneDiff, TextRenderNode } from "../core/scene";
import type { Viewport } from "../core/types";
import type { DrawEnv } from "./draw/env";
import { drawScene } from "./draw";
import { loadFonts } from "./fonts";
import { createImageStore } from "./image-store";
import type { RasterizeRequest, Renderer, RendererSize } from "./protocol";
import type { TextLine } from "./text-layout";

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
  layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
  isFrameScheduled: boolean;
  frameHandle: number;
}

interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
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

function toBaseMatrix(viewport: Viewport, dpr: number): Matrix {
  return [
    dpr * viewport.scale.x,
    0,
    0,
    dpr * viewport.scale.y,
    dpr * viewport.position.x,
    dpr * viewport.position.y,
  ];
}

function nodeBounds(node: RenderNode): Bounds {
  const [a, b, c, d, e, f] = node.world;
  const xs = [0, node.width].flatMap((x) =>
    [0, node.height].map((y) => a * x + c * y + e),
  );
  const ys = [0, node.width].flatMap((x) =>
    [0, node.height].map((y) => b * x + d * y + f),
  );
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

function unionBounds(boundsList: readonly Bounds[]): Bounds | null {
  if (boundsList.length === 0) return null;
  return {
    left: Math.min(...boundsList.map((bounds) => bounds.left)),
    top: Math.min(...boundsList.map((bounds) => bounds.top)),
    right: Math.max(...boundsList.map((bounds) => bounds.right)),
    bottom: Math.max(...boundsList.map((bounds) => bounds.bottom)),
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
    layouts: new WeakMap(),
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

  const images = createImageStore(() => scheduleFrame());

  const createEnv = (
    context: OffscreenCanvasRenderingContext2D,
    base: Matrix,
  ): DrawEnv => ({
    ctx: context,
    nodes: cell.nodes,
    base,
    deviceScale: Math.hypot(base[0], base[1]),
    images,
    layouts: cell.layouts,
  });

  const drawFrame = () => {
    cell.isFrameScheduled = false;
    const context = content.getContext("2d");
    if (context === null) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = cell.background;
    context.fillRect(0, 0, content.width, content.height);

    const base = toBaseMatrix(cell.viewport, cell.size.dpr);
    drawScene(createEnv(context, base), cell.rootIds);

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
  loadFonts().then(() => {
    cell.layouts = new WeakMap();
    scheduleFrame();
  });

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

  const registerIcon = (source: string, bitmap: ImageBitmap | null) =>
    images.put(source, bitmap);

  const rasterize = async (request: RasterizeRequest): Promise<Blob> => {
    const roots = request.rootIds.filter((id) => Object.hasOwn(cell.nodes, id));
    const bounds = unionBounds(roots.map((id) => nodeBounds(cell.nodes[id])));
    if (bounds === null) throw new Error("There is nothing to export");

    const ratio = request.pixelRatio;
    const canvas = new OffscreenCanvas(
      Math.max(1, Math.ceil((bounds.right - bounds.left) * ratio)),
      Math.max(1, Math.ceil((bounds.bottom - bounds.top) * ratio)),
    );
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("The export canvas is unavailable");
    drawScene(
      createEnv(context, [
        ratio,
        0,
        0,
        ratio,
        -bounds.left * ratio,
        -bounds.top * ratio,
      ]),
      roots,
    );
    return canvas.convertToBlob({ type: "image/png" });
  };

  const dispose = () => {
    cancelFrame(cell.frameHandle);
    cell.isFrameScheduled = false;
    images.dispose();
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
