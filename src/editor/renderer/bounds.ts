import type { RenderNode } from "../core/scene";

export interface Bounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const STROKE_REACH = 2;
const SHADOW_BLUR_REACH = 2;

export function intersectsBounds(left: Bounds, right: Bounds): boolean {
  return (
    left.left <= right.right &&
    right.left <= left.right &&
    left.top <= right.bottom &&
    right.top <= left.bottom
  );
}

export function unionBounds(boundsList: readonly Bounds[]): Bounds | null {
  if (boundsList.length === 0) return null;
  return {
    left: Math.min(...boundsList.map((bounds) => bounds.left)),
    top: Math.min(...boundsList.map((bounds) => bounds.top)),
    right: Math.max(...boundsList.map((bounds) => bounds.right)),
    bottom: Math.max(...boundsList.map((bounds) => bounds.bottom)),
  };
}

function strokePadding(node: RenderNode): number {
  return node.stroke === null ? 0 : node.strokeWidth * STROKE_REACH;
}

export function shadowPadding(node: RenderNode): number {
  if (node.shadow === null) return 0;
  const { blur, offsetX, offsetY } = node.shadow;
  return (
    blur * SHADOW_BLUR_REACH + Math.max(Math.abs(offsetX), Math.abs(offsetY))
  );
}

export function localExtent(node: RenderNode): Bounds {
  if (node.kind !== "DRAW") {
    return { left: 0, top: 0, right: node.width, bottom: node.height };
  }
  const xs = node.points.filter((_, index) => index % 2 === 0);
  const ys = node.points.filter((_, index) => index % 2 === 1);
  return {
    left: Math.min(0, ...xs),
    top: Math.min(0, ...ys),
    right: Math.max(node.width, ...xs),
    bottom: Math.max(node.height, ...ys),
  };
}

export function nodeBounds(node: RenderNode): Bounds {
  const padding = strokePadding(node) + shadowPadding(node);
  const extent = localExtent(node);
  const [a, b, c, d, e, f] = node.world;
  const corners: readonly (readonly [number, number])[] = [
    [extent.left - padding, extent.top - padding],
    [extent.right + padding, extent.top - padding],
    [extent.right + padding, extent.bottom + padding],
    [extent.left - padding, extent.bottom + padding],
  ];
  const xs = corners.map(([x, y]) => a * x + c * y + e);
  const ys = corners.map(([x, y]) => b * x + d * y + f);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}
