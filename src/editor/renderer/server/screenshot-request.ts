import type { RasterizeRequest } from "../protocol";

export const MAX_SCREENSHOT_SIDE = 2048;
export const MIN_SCREENSHOT_SCALE = 0.25;
export const MAX_SCREENSHOT_SCALE = 2;

export interface ScreenshotSize {
  readonly scale: number;
  readonly maxSide: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function screenshotRequestOf(
  rootIds: readonly string[],
  size: ScreenshotSize,
): RasterizeRequest {
  return {
    rootIds,
    margin: 0,
    size: {
      kind: "content",
      pixelRatio: clamp(size.scale, MIN_SCREENSHOT_SCALE, MAX_SCREENSHOT_SCALE),
      maxSide: clamp(size.maxSide, 1, MAX_SCREENSHOT_SIDE),
    },
  };
}
