import type { Point, Viewport } from "./types";

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 90;

const ZOOM_SENSITIVITY = 0.002;

export interface WheelInput {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly anchor: Point;
  readonly isZoom: boolean;
}

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function panViewport(
  viewport: Viewport,
  deltaX: number,
  deltaY: number,
): Viewport {
  return {
    ...viewport,
    position: {
      x: viewport.position.x - deltaX,
      y: viewport.position.y - deltaY,
    },
  };
}

export function zoomViewportAt(
  viewport: Viewport,
  anchor: Point,
  factor: number,
): Viewport {
  const previousScale = viewport.scale.x;
  const nextScale = clampScale(previousScale * factor);
  const worldX = (anchor.x - viewport.position.x) / previousScale;
  const worldY = (anchor.y - viewport.position.y) / previousScale;
  return {
    scale: { x: nextScale, y: nextScale },
    position: {
      x: anchor.x - worldX * nextScale,
      y: anchor.y - worldY * nextScale,
    },
  };
}

export function applyWheel(viewport: Viewport, wheel: WheelInput): Viewport {
  if (wheel.isZoom) {
    return zoomViewportAt(
      viewport,
      wheel.anchor,
      Math.exp(-wheel.deltaY * ZOOM_SENSITIVITY),
    );
  }
  return panViewport(viewport, wheel.deltaX, wheel.deltaY);
}
