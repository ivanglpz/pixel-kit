import type { FrameRenderNode } from "../../core/scene";
import type { DrawEnv } from "./env";
import { traceRoundedRect } from "./path.hot";
import { fillCurrentPath, strokeCurrentPath } from "./paint.hot";

export function drawFrame(env: DrawEnv, node: FrameRenderNode) {
  const { ctx } = env;
  ctx.globalAlpha = node.opacity;
  ctx.beginPath();
  traceRoundedRect(ctx, node.width, node.height, node.radii);
  fillCurrentPath(env, node);
  strokeCurrentPath(env, node);
}
