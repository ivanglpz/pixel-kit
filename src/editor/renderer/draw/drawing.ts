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
  const [startX, startY] = points;
  if (startX === undefined || startY === undefined) return;
  ctx.moveTo(startX, startY);
  points.slice(2).forEach((value, index) => {
    const y = points[index + 3];
    if (index % 2 === 0 && y !== undefined) ctx.lineTo(value, y);
  });
  strokeCurrentPath(env, node);
}
