import type { IconRenderNode, ImageRenderNode } from "../../core/scene";
import type { ImageEntry } from "../image-cache";
import { calculateCoverCrop } from "./cover";
import type { DrawEnv } from "./env";
import { traceRoundedRect } from "./path.hot";
import {
  applyShadow,
  clearShadow,
  fillCurrentPath,
  strokeCurrentPath,
} from "./paint.hot";

const PLACEHOLDER_FILL = "#d4d4d8";
const PLACEHOLDER_LINE = "#a1a1aa";

function drawPlaceholder(env: DrawEnv, node: ImageRenderNode | IconRenderNode) {
  const { ctx } = env;
  ctx.fillStyle = PLACEHOLDER_FILL;
  ctx.fillRect(0, 0, node.width, node.height);
  ctx.strokeStyle = PLACEHOLDER_LINE;
  ctx.lineWidth = 1 / env.deviceScale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(node.width, node.height);
  ctx.moveTo(node.width, 0);
  ctx.lineTo(0, node.height);
  ctx.stroke();
}

function drawBitmap(
  env: DrawEnv,
  node: ImageRenderNode | IconRenderNode,
  bitmap: ImageBitmap,
) {
  const { ctx } = env;
  const crop = calculateCoverCrop(
    bitmap.width,
    bitmap.height,
    node.width,
    node.height,
  );
  if (node.fill === null) applyShadow(env, node.shadow);
  ctx.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    node.width,
    node.height,
  );
  clearShadow(ctx);
}

interface EntryDrawing {
  readonly node: ImageRenderNode | IconRenderNode;
  readonly key: string;
  readonly entry: ImageEntry | null;
}

function coverTargetWidth(
  env: DrawEnv,
  node: ImageRenderNode | IconRenderNode,
  source: ImageBitmap,
): number {
  const crop = calculateCoverCrop(
    source.width,
    source.height,
    node.width,
    node.height,
  );
  return (node.width * env.deviceScale * source.width) / crop.width;
}

function drawEntry(env: DrawEnv, { node, key, entry }: EntryDrawing) {
  if (entry === null) return;
  const bitmap =
    entry.kind === "ready"
      ? env.images.bitmapFor(key, coverTargetWidth(env, node, entry.bitmap))
      : null;
  if (bitmap === null) {
    drawPlaceholder(env, node);
    return;
  }
  drawBitmap(env, node, bitmap);
}

function drawCovered(
  env: DrawEnv,
  node: ImageRenderNode | IconRenderNode,
  key: string,
  entry: ImageEntry | null,
) {
  const { ctx } = env;
  const hasRadius = node.radii.some((radius) => radius > 0);

  ctx.globalAlpha = node.opacity;
  ctx.beginPath();
  traceRoundedRect(ctx, node.width, node.height, node.radii);
  fillCurrentPath(env, node);

  ctx.save();
  if (hasRadius) ctx.clip();
  drawEntry(env, { node, key, entry });
  ctx.restore();

  strokeCurrentPath(env, node);
}

export function drawImage(env: DrawEnv, node: ImageRenderNode) {
  drawCovered(env, node, node.src, env.images.request(node.src));
}

export function drawIcon(env: DrawEnv, node: IconRenderNode) {
  drawCovered(env, node, node.source, env.images.peek(node.source));
}
