import type { RasterizeRequest, Renderer } from "../renderer/protocol";

type RasterizingRenderer = Pick<Renderer, "rasterize">;

interface ActiveRendererCell {
  renderer: RasterizingRenderer | null;
}

// Único punto mutable del módulo: el renderer del canvas montado.
const cell: ActiveRendererCell = { renderer: null };

export function publishRenderer(renderer: RasterizingRenderer): () => void {
  cell.renderer = renderer;
  return () => {
    if (cell.renderer === renderer) cell.renderer = null;
  };
}

export function rasterizeActive(request: RasterizeRequest): Promise<Blob> {
  const { renderer } = cell;
  if (renderer === null) {
    return Promise.reject(new Error("The canvas isn't ready"));
  }
  return renderer.rasterize(request);
}
