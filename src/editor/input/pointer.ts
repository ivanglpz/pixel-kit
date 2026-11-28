import type { PointerInput } from "../core/interaction/input";
import { screenToWorld } from "../core/viewport";
import type { Point, Viewport } from "../core/types";

interface ClientPosition {
  readonly clientX: number;
  readonly clientY: number;
}

export function toContainerPoint(
  event: ClientPosition,
  container: HTMLElement,
): Point {
  const bounds = container.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

export function toPointerInput(
  event: PointerEvent,
  container: HTMLElement,
  viewport: Viewport,
): PointerInput {
  return {
    point: screenToWorld(viewport, toContainerPoint(event, container)),
    shiftKey: event.shiftKey,
    altKey: event.altKey,
  };
}
