import type { Rect } from "./spatial-index";
import type { Point, Viewport } from "./types";

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 90;

const ZOOM_SENSITIVITY = 0.002;
const FIT_MARGIN = 0.9;

export interface ViewSize {
  readonly width: number;
  readonly height: number;
}

export interface WheelInput {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly anchor: Point;
  readonly isZoom: boolean;
}

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function screenToWorld(viewport: Viewport, screen: Point): Point {
  return {
    x: (screen.x - viewport.position.x) / viewport.scale.x,
    y: (screen.y - viewport.position.y) / viewport.scale.y,
  };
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

export type PointPair = readonly [Point, Point];

function midpoint([a, b]: PointPair): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function distance([a, b]: PointPair): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function pinchViewport(
  viewport: Viewport,
  from: PointPair,
  to: PointPair,
): Viewport {
  const fromMid = midpoint(from);
  const toMid = midpoint(to);
  const fromDistance = distance(from);
  const factor = fromDistance === 0 ? 1 : distance(to) / fromDistance;
  const zoomed = zoomViewportAt(viewport, fromMid, factor);
  return panViewport(zoomed, fromMid.x - toMid.x, fromMid.y - toMid.y);
}

const LINE_HEIGHT_PX = 16;
const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;

export function toPixelDelta(
  delta: number,
  deltaMode: number,
  pageSize: number,
): number {
  if (deltaMode === DOM_DELTA_LINE) return delta * LINE_HEIGHT_PX;
  if (deltaMode === DOM_DELTA_PAGE) return delta * pageSize;
  return delta;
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

export function fitViewport(bounds: Rect, size: ViewSize): Viewport {
  const width = Math.max(bounds.width, 1);
  const height = Math.max(bounds.height, 1);
  const scale = clampScale(
    Math.min(size.width / width, size.height / height) * FIT_MARGIN,
  );
  return {
    scale: { x: scale, y: scale },
    position: {
      x: -bounds.x * scale + (size.width - width * scale) / 2,
      y: -bounds.y * scale + (size.height - height * scale) / 2,
    },
  };
}
