import {
  FONT_FALLBACK_STACK,
  fontFamilyStack,
} from "../../core/fonts/font-family";
import { cssFontWeight } from "../../core/fonts/resolve-font";
import type { TextRenderNode } from "../../core/scene";
import { LINE_HEIGHT, layoutText, type TextLine } from "../text-layout";
import type { DrawEnv } from "./env";
import { applyShadow, clearShadow } from "./paint.hot";

const MIN_READABLE_TEXT_PX = 4;
const BAR_HEIGHT_RATIO = 0.5;
const BAR_WIDTH_RATIO = 0.9;
const BAR_ALPHA = 0.45;

function drawTextBars(env: DrawEnv, node: TextRenderNode, fill: string) {
  const { ctx } = env;
  const lineHeight = node.fontSize * LINE_HEIGHT;
  const lineCount = Math.max(1, Math.floor(node.height / lineHeight));
  const barHeight = node.fontSize * BAR_HEIGHT_RATIO;
  ctx.globalAlpha = node.opacity * BAR_ALPHA;
  ctx.fillStyle = fill;
  Array.from({ length: lineCount }, (_, index) =>
    ctx.fillRect(
      0,
      index * lineHeight + (lineHeight - barHeight) / 2,
      node.width * BAR_WIDTH_RATIO,
      barHeight,
    ),
  );
}

function fontOf(env: DrawEnv, node: TextRenderNode): string {
  const weight = cssFontWeight(node.fontFamily, node.fontWeight);
  const family = env.isFontReady(node.fontFamily, weight)
    ? fontFamilyStack(node.fontFamily)
    : FONT_FALLBACK_STACK;
  return `${weight} ${node.fontSize}px ${family}`;
}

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

  if (node.fontSize * env.deviceScale < MIN_READABLE_TEXT_PX) {
    drawTextBars(env, node, node.fill);
    return;
  }

  ctx.font = fontOf(env, node);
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
