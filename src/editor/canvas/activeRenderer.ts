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

const cell: { current: ActiveRendererCell } = { current: { active: null } };

export function publishRenderer(
  core: EditorCore,
  renderer: RasterizingRenderer,
): () => void {
  const published: ActiveRenderer = { core, renderer };
  cell.current = { ...cell.current, active: published };
  return () => {
    if (cell.current.active === published)
      cell.current = { ...cell.current, active: null };
  };
}

export function rasterizeActive(
  core: EditorCore,
  request: RasterizeRequest,
): Promise<Blob> {
  const { active } = cell.current;
  if (active === null || active.core !== core) {
    return Promise.reject(new Error("The canvas isn't ready"));
  }
  return active.renderer.rasterize(request);
}
