import type { CornerRadii } from "../../core/scene";
import type { DrawContext } from "./env";

function clampRadius(radius: number, limit: number): number {
  return Math.max(0, Math.min(radius, limit));
}

export function traceRoundedRect(
  ctx: DrawContext,
  width: number,
  height: number,
  radii: CornerRadii,
) {
  const limit = Math.min(width, height) / 2;
  const topLeft = clampRadius(radii[0], limit);
  const topRight = clampRadius(radii[1], limit);
  const bottomRight = clampRadius(radii[2], limit);
  const bottomLeft = clampRadius(radii[3], limit);
  ctx.moveTo(topLeft, 0);
  ctx.lineTo(width - topRight, 0);
  ctx.arcTo(width, 0, width, topRight, topRight);
  ctx.lineTo(width, height - bottomRight);
  ctx.arcTo(width, height, width - bottomRight, height, bottomRight);
  ctx.lineTo(bottomLeft, height);
  ctx.arcTo(0, height, 0, height - bottomLeft, bottomLeft);
  ctx.lineTo(0, topLeft);
  ctx.arcTo(0, 0, topLeft, 0, topLeft);
  ctx.closePath();
}
