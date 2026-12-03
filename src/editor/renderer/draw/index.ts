import { multiplyMatrix } from "../../core/matrix";
import type { RenderNode } from "../../core/scene";
import { drawIcon, drawImage } from "./bitmap";
import { drawStroke } from "./drawing";
import type { DrawEnv } from "./env";
import { drawFrame } from "./frame.hot";
import { drawCachedShadow } from "./shadow-sprite";
import { drawText } from "./text";

function drawSelf(env: DrawEnv, node: RenderNode) {
  switch (node.kind) {
    case "FRAME":
      return drawFrame(env, node);
    case "TEXT":
      return drawText(env, node);
    case "IMAGE":
      return drawImage(env, node);
    case "ICON":
      return drawIcon(env, node);
    case "DRAW":
      return drawStroke(env, node);
  }
}

function drawNode(env: DrawEnv, nodeId: string) {
  const node = Object.hasOwn(env.nodes, nodeId) ? env.nodes[nodeId] : undefined;
  if (node === undefined) return;
  if (env.visible !== null && !Object.hasOwn(env.visible, nodeId)) return;
  if (env.hidden !== null && Object.hasOwn(env.hidden, nodeId)) return;
  const { ctx } = env;
  const matrix = multiplyMatrix(env.base, node.world);

  const hasShadowSprite = drawCachedShadow(env, node, drawSelf);
  ctx.save();
  ctx.setTransform(...matrix);
  drawSelf(hasShadowSprite ? { ...env, isShadowEnabled: false } : env, node);
  ctx.restore();

  if (node.children.length === 0) return;
  ctx.save();
  ctx.setTransform(...matrix);
  if (node.kind === "FRAME") {
    ctx.beginPath();
    ctx.rect(0, 0, node.width, node.height);
    ctx.clip();
  }
  node.children.forEach((childId) => drawNode(env, childId));
  ctx.restore();
}

export function drawScene(env: DrawEnv, rootIds: readonly string[]) {
  rootIds.forEach((rootId) => drawNode(env, rootId));
}
