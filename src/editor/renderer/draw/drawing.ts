import type { DrawRenderNode } from "../../core/scene";
import type { DrawEnv } from "./env";
import { strokeCurrentPath } from "./paint.hot";

const MIN_POINTS = 4;

export function drawStroke(env: DrawEnv, node: DrawRenderNode) {
  const { ctx } = env;
  const { points } = node;
  if (points.length < MIN_POINTS) return;

  ctx.globalAlpha = node.opacity;
  ctx.lineCap = node.lineCap;
  ctx.lineJoin = node.lineJoin;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  points.slice(2).forEach((value, index) => {
    if (index % 2 === 0) ctx.lineTo(value, points[index + 3]);
  });
  strokeCurrentPath(env, node);
}
