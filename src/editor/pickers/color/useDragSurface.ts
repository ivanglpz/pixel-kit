import type { PointerEvent } from "react";

export interface DragPoint {
  readonly x: number;
  readonly y: number;
}

interface SurfaceRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function ratio(position: number, start: number, size: number): number {
  return size === 0 ? 0 : Math.min(Math.max((position - start) / size, 0), 1);
}

export function pointFromRect(
  clientX: number,
  clientY: number,
  rect: SurfaceRect,
): DragPoint {
  return {
    x: ratio(clientX, rect.left, rect.width),
    y: ratio(clientY, rect.top, rect.height),
  };
}

function pointOf(event: PointerEvent<HTMLElement>): DragPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return pointFromRect(event.clientX, event.clientY, rect);
}

export function useDragSurface(
  onMove: (point: DragPoint) => void,
  onEnd: (point: DragPoint) => void,
) {
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      onMove(pointOf(event));
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      onMove(pointOf(event));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      event.currentTarget.releasePointerCapture(event.pointerId);
      onEnd(pointOf(event));
    },
  };
}
