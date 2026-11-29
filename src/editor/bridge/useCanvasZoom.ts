import { getCurrentPage } from "../core/document";
import {
  fitPageViewport,
  nextZoomScale,
  zoomViewportToScale,
  type ZoomDirection,
} from "../core/fit";
import type { EditorSnapshot } from "../core/session";
import { getCanvasViewSize } from "./canvas-view";
import { useCore } from "./CoreContext";
import { useCoreSelector } from "./useCoreSelector";

interface CanvasZoom {
  readonly scale: number | null;
  readonly fit: () => void;
  readonly zoomTo: (scale: number) => void;
  readonly zoomStep: (direction: ZoomDirection) => void;
}

function selectZoomScale(snapshot: EditorSnapshot): number | null {
  return getCurrentPage(snapshot.doc)?.viewport.scale.x ?? null;
}

export function useCanvasZoom(): CanvasZoom {
  const core = useCore();

  const scale = useCoreSelector(["viewport", "doc"], selectZoomScale);

  const fit = () => {
    const page = getCurrentPage(core.getSnapshot().doc);
    const size = getCanvasViewSize(core);
    if (page === null || size === null) return;
    const viewport = fitPageViewport(page, size);
    if (viewport !== null) core.setViewport(viewport);
  };

  const zoomTo = (nextScale: number) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    const size = getCanvasViewSize(core);
    if (page === null || size === null) return;
    core.setViewport(zoomViewportToScale(page.viewport, size, nextScale));
  };

  const zoomStep = (direction: ZoomDirection) => {
    if (scale !== null) zoomTo(nextZoomScale(scale, direction));
  };

  return { scale, fit, zoomTo, zoomStep };
}
