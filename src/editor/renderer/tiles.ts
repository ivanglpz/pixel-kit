import type { Viewport } from "../core/types";
import type { Bounds } from "./bounds";
import type { RendererSize } from "./protocol";

export interface TileCoord {
  readonly tier: number;
  readonly x: number;
  readonly y: number;
}

export interface DeviceRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const TILE_SIZE = 512;

const TIER_BIAS = 0.25;

export function tierFor(deviceScale: number): number {
  return Math.round(Math.log2(deviceScale) + TIER_BIAS);
}

export function tileScaleOf(tier: number): number {
  return 2 ** tier;
}

export function tileKey(coord: TileCoord): string {
  return `${coord.tier}:${coord.x}:${coord.y}`;
}

export function tileWorldBounds(coord: TileCoord): Bounds {
  const side = TILE_SIZE / tileScaleOf(coord.tier);
  return {
    left: coord.x * side,
    top: coord.y * side,
    right: (coord.x + 1) * side,
    bottom: (coord.y + 1) * side,
  };
}

export function tileBaseMatrix(coord: TileCoord) {
  const scale = tileScaleOf(coord.tier);
  return [
    scale,
    0,
    0,
    scale,
    -coord.x * TILE_SIZE,
    -coord.y * TILE_SIZE,
  ] as const;
}

export function visibleWorldBounds(
  viewport: Viewport,
  size: RendererSize,
): Bounds {
  const { scale, position } = viewport;
  return {
    left: -position.x / scale.x,
    top: -position.y / scale.y,
    right: (size.width - position.x) / scale.x,
    bottom: (size.height - position.y) / scale.y,
  };
}

function range(first: number, last: number): readonly number[] {
  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, offset) => first + offset,
  );
}

export function visibleTiles(
  viewport: Viewport,
  size: RendererSize,
  tier: number,
): readonly TileCoord[] {
  const world = visibleWorldBounds(viewport, size);
  const side = TILE_SIZE / tileScaleOf(tier);
  const firstX = Math.floor(world.left / side);
  const lastX = Math.floor(world.right / side);
  const firstY = Math.floor(world.top / side);
  const lastY = Math.floor(world.bottom / side);
  const centerX = (firstX + lastX) / 2;
  const centerY = (firstY + lastY) / 2;
  return range(firstX, lastX)
    .flatMap((x) =>
      range(firstY, lastY).map((y): TileCoord => ({ tier, x, y })),
    )
    .toSorted(
      (left, right) =>
        (left.x - centerX) ** 2 +
        (left.y - centerY) ** 2 -
        ((right.x - centerX) ** 2 + (right.y - centerY) ** 2),
    );
}

export function tileDeviceRect(
  coord: TileCoord,
  viewport: Viewport,
  dpr: number,
): DeviceRect {
  const world = tileWorldBounds(coord);
  const left = (world.left * viewport.scale.x + viewport.position.x) * dpr;
  const top = (world.top * viewport.scale.y + viewport.position.y) * dpr;
  const right = (world.right * viewport.scale.x + viewport.position.x) * dpr;
  const bottom = (world.bottom * viewport.scale.y + viewport.position.y) * dpr;
  const x = Math.floor(left);
  const y = Math.floor(top);
  return {
    x,
    y,
    width: Math.ceil(right) - x,
    height: Math.ceil(bottom) - y,
  };
}
