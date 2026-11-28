import type { RenderNode, ShadowStyle } from "../../core/scene";
import type { DrawContext, DrawEnv } from "./env";

const NO_SHADOW_COLOR = "rgba(0, 0, 0, 0)";
const NO_DASH: number[] = [];
const DASH_PATTERN: number[] = [0];

export function applyShadow(env: DrawEnv, shadow: ShadowStyle | null) {
  if (shadow === null || !env.isShadowEnabled) return;
  const { ctx, deviceScale } = env;
  ctx.shadowColor = shadow.color;
  ctx.shadowBlur = shadow.blur * deviceScale;
  ctx.shadowOffsetX = shadow.offsetX * deviceScale + env.shadowShift;
  ctx.shadowOffsetY = shadow.offsetY * deviceScale;
}

export function clearShadow(ctx: DrawContext) {
  ctx.shadowColor = NO_SHADOW_COLOR;
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

export function fillCurrentPath(env: DrawEnv, node: RenderNode) {
  if (node.fill === null) return;
  const { ctx } = env;
  applyShadow(env, node.shadow);
  ctx.fillStyle = node.fill;
  ctx.fill();
  clearShadow(ctx);
}

export function strokeCurrentPath(env: DrawEnv, node: RenderNode) {
  if (node.stroke === null) return;
  const { ctx } = env;
  if (node.fill === null) applyShadow(env, node.shadow);
  ctx.lineWidth = node.strokeWidth;
  DASH_PATTERN[0] = node.dash;
  ctx.setLineDash(node.dash > 0 ? DASH_PATTERN : NO_DASH);
  ctx.strokeStyle = node.stroke;
  ctx.stroke();
  clearShadow(ctx);
}
