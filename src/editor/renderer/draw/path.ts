import type { CornerRadii } from "../../core/scene";
import type { DrawContext } from "./env";

export function traceRoundedRect(
  ctx: DrawContext,
  width: number,
  height: number,
  radii: CornerRadii,
) {
  const limit = Math.min(width, height) / 2;
  const [topLeft, topRight, bottomRight, bottomLeft] = radii.map((radius) =>
    Math.max(0, Math.min(radius, limit)),
  );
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
