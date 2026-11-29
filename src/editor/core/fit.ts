import type { PageState } from "./document";
import { unionRects } from "./interaction/rect";
import {
  buildSpatialIndex,
  type Rect,
  type SpatialIndex,
} from "./spatial-index";
import type { Viewport } from "./types";
import {
  fitViewport,
  MAX_SCALE,
  MIN_SCALE,
  screenToWorld,
  type ViewSize,
} from "./viewport";

export type ZoomDirection = "in" | "out";

const ZOOM_STEPS: readonly number[] = [
  0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 16, 32, 64,
];

const STEP_TOLERANCE = 1.001;

export function rootContentBounds(index: SpatialIndex): Rect | null {
  return unionRects(
    index.entries
      .filter((entry) => entry.depth === 0)
      .map((entry) => entry.bounds),
  );
}

export function fitPageViewport(
  page: PageState,
  size: ViewSize,
): Viewport | null {
  if (size.width <= 0 || size.height <= 0) return null;
  const bounds = rootContentBounds(buildSpatialIndex(page));
  return bounds === null ? null : fitViewport(bounds, size);
}

export function nextZoomScale(scale: number, direction: ZoomDirection): number {
  if (direction === "in") {
    return (
      ZOOM_STEPS.find((step) => step > scale * STEP_TOLERANCE) ?? MAX_SCALE
    );
  }
  return (
    ZOOM_STEPS.findLast((step) => step < scale / STEP_TOLERANCE) ?? MIN_SCALE
  );
}

export function zoomViewportToScale(
  viewport: Viewport,
  size: ViewSize,
  scale: number,
): Viewport {
  const center = { x: size.width / 2, y: size.height / 2 };
  const world = screenToWorld(viewport, center);
  const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
  return {
    scale: { x: nextScale, y: nextScale },
    position: {
      x: center.x - world.x * nextScale,
      y: center.y - world.y * nextScale,
    },
  };
}
