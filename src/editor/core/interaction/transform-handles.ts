import type { TransformHandle } from "./types";

export const HANDLE_SIZE_PIXELS = 10;
export const HANDLE_HIT_PIXELS = 6;
export const ROTATE_OFFSET_PIXELS = 28;

export interface HandleAnchor {
  readonly handle: TransformHandle;
  readonly x: number;
  readonly y: number;
}

export function handleAnchors(
  width: number,
  height: number,
  canRotate: boolean,
  scale: number,
): readonly HandleAnchor[] {
  const rotate: readonly HandleAnchor[] = canRotate
    ? [{ handle: "rotate", x: width / 2, y: -ROTATE_OFFSET_PIXELS / scale }]
    : [];
  return [
    ...rotate,
    { handle: "nw", x: 0, y: 0 },
    { handle: "ne", x: width, y: 0 },
    { handle: "se", x: width, y: height },
    { handle: "sw", x: 0, y: height },
    { handle: "n", x: width / 2, y: 0 },
    { handle: "e", x: width, y: height / 2 },
    { handle: "s", x: width / 2, y: height },
    { handle: "w", x: 0, y: height / 2 },
  ];
}
