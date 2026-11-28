import { multiplyMatrix } from "../../core/matrix";
import type { RenderNode } from "../../core/scene";
import { localExtent, shadowPadding } from "../bounds";
import { contextOf, createSurface, type Surface } from "../surface";
import type { DrawEnv } from "./env";

const MAX_SPRITE_SIDE = 2048;
const MIN_READABLE_TEXT_PX = 4;
const AXIS_TOLERANCE = 1e-9;

type SpriteDrawer = (env: DrawEnv, node: RenderNode) => void;

function isAxisAligned(node: RenderNode): boolean {
  const [a, b, c, d] = node.world;
  return (
    Math.abs(b) < AXIS_TOLERANCE &&
    Math.abs(c) < AXIS_TOLERANCE &&
    a === 1 &&
    d === 1
  );
}

function canUseSprite(env: DrawEnv, node: RenderNode): boolean {
  if (env.shadows === null || node.shadow === null) return false;
  if (!env.isShadowEnabled || !isAxisAligned(node)) return false;
  if (node.kind === "IMAGE" || node.kind === "ICON") return false;
  if (node.kind === "TEXT") {
    return node.fontSize * env.deviceScale >= MIN_READABLE_TEXT_PX;
  }
  return true;
}

function renderSprite(
  env: DrawEnv,
  node: RenderNode,
  drawSelf: SpriteDrawer,
  origin: { readonly x: number; readonly y: number },
  pixelWidth: number,
  pixelHeight: number,
): Surface | null {
  const canvas = createSurface(pixelWidth, pixelHeight);
  const ctx = contextOf(canvas);
  if (ctx === null || env.shadows === null) return null;
  const scale = env.deviceScale;
  const base = [
    scale,
    0,
    0,
    scale,
    -origin.x * scale - pixelWidth,
    -origin.y * scale,
  ] as const;
  ctx.setTransform(...base);
  drawSelf(
    {
      ...env,
      ctx,
      base,
      visible: null,
      shadows: null,
      isShadowEnabled: true,
      shadowShift: pixelWidth,
    },
    node,
  );
  return canvas;
}

export function drawCachedShadow(
  env: DrawEnv,
  node: RenderNode,
  drawSelf: SpriteDrawer,
): boolean {
  const { shadows } = env;
  if (shadows === null || !canUseSprite(env, node)) return false;

  const scale = env.deviceScale;
  const pad = shadowPadding(node) + node.strokeWidth;
  const extent = localExtent(node);
  const origin = { x: extent.left - pad, y: extent.top - pad };
  const pixelWidth = Math.ceil((extent.right - extent.left + pad * 2) * scale);
  const pixelHeight = Math.ceil((extent.bottom - extent.top + pad * 2) * scale);
  if (pixelWidth > MAX_SPRITE_SIDE || pixelHeight > MAX_SPRITE_SIDE) {
    return false;
  }

  const cached = shadows.get(node, scale);
  const canvas =
    cached === null
      ? renderSprite(env, node, drawSelf, origin, pixelWidth, pixelHeight)
      : cached.canvas;
  if (canvas === null) return false;
  if (cached === null) shadows.put(node, scale, canvas);

  const { ctx } = env;
  ctx.save();
  ctx.setTransform(...multiplyMatrix(env.base, node.world));
  ctx.globalAlpha = 1;
  ctx.drawImage(
    canvas,
    origin.x,
    origin.y,
    pixelWidth / scale,
    pixelHeight / scale,
  );
  ctx.restore();
  return true;
}
