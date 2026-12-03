import { getCurrentPage } from "../core/document";
import type { EditorCore } from "../core/session";
import type { Point } from "../core/types";
import { screenToWorld, type ViewSize } from "../core/viewport";

const CANVAS_ATTRIBUTE = "data-editor-canvas";

export function registerCanvasContainer(container: HTMLElement): () => void {
  container.setAttribute(CANVAS_ATTRIBUTE, "");
  return () => container.removeAttribute(CANVAS_ATTRIBUTE);
}

function findCanvasContainer(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${CANVAS_ATTRIBUTE}]`);
}

export function getCanvasViewCenter(core: EditorCore): Point | null {
  const page = getCurrentPage(core.getSnapshot().doc);
  const container = findCanvasContainer();
  if (page === null || container === null) return null;
  return screenToWorld(page.viewport, {
    x: container.clientWidth / 2,
    y: container.clientHeight / 2,
  });
}

export function getCanvasViewSize(): ViewSize | null {
  const container = findCanvasContainer();
  if (container === null) return null;
  return { width: container.clientWidth, height: container.clientHeight };
}
