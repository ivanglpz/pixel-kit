import { MOUSE } from "../constants/mouse";
import { getCurrentPage } from "../core/document";
import type { InputController } from "../core/interaction/controller";
import type { EditorCore } from "../core/session";
import { applyWheel, panViewport, toPixelDelta } from "../core/viewport";
import { toContainerPoint, toPointerInput } from "./pointer";

interface PanCell {
  pointerId: number | null;
  x: number;
  y: number;
}

interface EditCell {
  pointerId: number | null;
}

function isPanButton(button: number, isPanDraggable: boolean): boolean {
  return button === MOUSE.WHEEL || (isPanDraggable && button === MOUSE.LEFT);
}

export function attachPointerInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  isPanDraggable: boolean,
): () => void {
  // Puntos mutables del puntero: quién lo tiene capturado y la última posición del paneo.
  const pan: PanCell = { pointerId: null, x: 0, y: 0 };
  const edit: EditCell = { pointerId: null };

  const readInput = (event: MouseEvent) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return null;
    return toPointerInput(event, container, page.viewport);
  };

  const handleWheel = (event: WheelEvent) => {
    event.preventDefault();
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    core.setViewport(
      applyWheel(page.viewport, {
        deltaX: toPixelDelta(
          event.deltaX,
          event.deltaMode,
          container.clientWidth,
        ),
        deltaY: toPixelDelta(
          event.deltaY,
          event.deltaMode,
          container.clientHeight,
        ),
        anchor: toContainerPoint(event, container),
        isZoom: event.ctrlKey || event.metaKey,
      }),
    );
  };

  const startPan = (event: PointerEvent) => {
    event.preventDefault();
    pan.pointerId = event.pointerId;
    pan.x = event.clientX;
    pan.y = event.clientY;
    container.setPointerCapture(event.pointerId);
  };

  const startEdit = (event: PointerEvent) => {
    const input = readInput(event);
    if (input === null || !controller.pointerDown(input)) return;
    edit.pointerId = event.pointerId;
    container.setPointerCapture(event.pointerId);
  };

  const movePan = (event: PointerEvent) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    core.setViewport(
      panViewport(page.viewport, pan.x - event.clientX, pan.y - event.clientY),
    );
    pan.x = event.clientX;
    pan.y = event.clientY;
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (isPanButton(event.button, isPanDraggable)) {
      startPan(event);
      return;
    }
    if (event.button === MOUSE.LEFT) startEdit(event);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (pan.pointerId === event.pointerId) {
      movePan(event);
      return;
    }
    if (edit.pointerId !== event.pointerId) return;
    const input = readInput(event);
    if (input !== null) controller.pointerMove(input);
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (pan.pointerId === event.pointerId) pan.pointerId = null;
    if (edit.pointerId !== event.pointerId) return;
    edit.pointerId = null;
    const input = readInput(event);
    if (input === null) controller.cancel();
    else controller.pointerUp(input);
  };

  const handleDoubleClick = (event: MouseEvent) => {
    if (event.button !== MOUSE.LEFT) return;
    const input = readInput(event);
    if (input !== null) controller.doubleClick(input);
  };

  const handlePointerCancel = (event: PointerEvent) => {
    if (pan.pointerId === event.pointerId) pan.pointerId = null;
    if (edit.pointerId !== event.pointerId) return;
    edit.pointerId = null;
    controller.cancel();
  };

  const handleBlur = () => {
    pan.pointerId = null;
    edit.pointerId = null;
    controller.cancel();
  };

  const releaseCapture = (pointerId: number | null) => {
    if (pointerId !== null && container.hasPointerCapture(pointerId)) {
      container.releasePointerCapture(pointerId);
    }
  };

  container.addEventListener("wheel", handleWheel, { passive: false });
  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("pointermove", handlePointerMove);
  container.addEventListener("pointerup", handlePointerUp);
  container.addEventListener("dblclick", handleDoubleClick);
  container.addEventListener("pointercancel", handlePointerCancel);
  container.addEventListener("lostpointercapture", handlePointerCancel);
  window.addEventListener("blur", handleBlur);

  return () => {
    container.removeEventListener("wheel", handleWheel);
    container.removeEventListener("pointerdown", handlePointerDown);
    container.removeEventListener("pointermove", handlePointerMove);
    container.removeEventListener("pointerup", handlePointerUp);
    container.removeEventListener("dblclick", handleDoubleClick);
    container.removeEventListener("pointercancel", handlePointerCancel);
    container.removeEventListener("lostpointercapture", handlePointerCancel);
    window.removeEventListener("blur", handleBlur);
    releaseCapture(edit.pointerId);
    releaseCapture(pan.pointerId);
    controller.cancel();
  };
}
