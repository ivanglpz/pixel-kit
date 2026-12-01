import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import type { Point } from "../core/types";
import { screenToWorld, type ViewSize } from "../core/viewport";

// eslint-disable-next-line pixel-kit/no-module-cache -- registro DOM por core previo a la regla; las claves son cores vivos y el WeakMap no retiene nada
const canvasContainers = new WeakMap<EditorCore, HTMLElement>();

export function registerCanvasContainer(
  core: EditorCore,
  container: HTMLElement,
): () => void {
  canvasContainers.set(core, container);
  return () => {
    if (canvasContainers.get(core) === container) {
      canvasContainers.delete(core);
    }
  };
}

export function getCanvasViewCenter(core: EditorCore): Point | null {
  const page = getCurrentPage(core.getSnapshot().doc);
  const container = canvasContainers.get(core);
  if (page === null || container === undefined) return null;
  return screenToWorld(page.viewport, {
    x: container.clientWidth / 2,
    y: container.clientHeight / 2,
  });
}

export function getCanvasViewSize(core: EditorCore): ViewSize | null {
  const container = canvasContainers.get(core);
  if (container === undefined) return null;
  return { width: container.clientWidth, height: container.clientHeight };
}
