import type { EditorCore } from "../core/session";
import type { RasterizeRequest, Renderer } from "../renderer/protocol";

type RasterizingRenderer = Pick<Renderer, "rasterize">;

interface ActiveRenderer {
  readonly core: EditorCore;
  readonly renderer: RasterizingRenderer;
}

interface ActiveRendererCell {
  active: ActiveRenderer | null;
}

// Único punto mutable del módulo: el renderer del canvas montado y el core que dibuja.
const cell: ActiveRendererCell = { active: null };

export function publishRenderer(
  core: EditorCore,
  renderer: RasterizingRenderer,
): () => void {
  const published: ActiveRenderer = { core, renderer };
  cell.active = published;
  return () => {
    if (cell.active === published) cell.active = null;
  };
}

export function rasterizeActive(
  core: EditorCore,
  request: RasterizeRequest,
): Promise<Blob> {
  const { active } = cell;
  if (active === null || active.core !== core) {
    return Promise.reject(new Error("The canvas isn't ready"));
  }
  return active.renderer.rasterize(request);
}
