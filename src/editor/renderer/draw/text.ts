import type { TextRenderNode } from "../../core/scene";
import { layoutText, type TextLine } from "../text-layout";
import type { DrawEnv } from "./env";
import { applyShadow, clearShadow } from "./paint";

const FALLBACK_FAMILY = "sans-serif";

function layoutFor(env: DrawEnv, node: TextRenderNode): readonly TextLine[] {
  const cached = env.layouts.get(node) ?? null;
  if (cached !== null) return cached;
  const lines = layoutText((text) => env.ctx.measureText(text).width, node);
  env.layouts.set(node, lines);
  return lines;
}

export function drawText(env: DrawEnv, node: TextRenderNode) {
  const { ctx } = env;
  if (node.fill === null) return;

  ctx.font = `${node.fontWeight} ${node.fontSize}px ${node.fontFamily}, ${FALLBACK_FAMILY}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.globalAlpha = node.opacity;
  ctx.fillStyle = node.fill;
  applyShadow(env, node.shadow);
  layoutFor(env, node).forEach((line) =>
    ctx.fillText(line.text, line.x, line.y),
  );
  clearShadow(ctx);
}
