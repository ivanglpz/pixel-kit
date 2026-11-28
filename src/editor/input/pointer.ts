import type { Point } from "../core/types";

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
