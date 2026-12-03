import { MOUSE } from "../constants/mouse";
import { getCurrentPage } from "../core/document";
import type { InputController } from "../core/interaction/controller";
import type { EditorCore } from "../core/session";
import {
  applyWheel,
  panViewport,
  pinchViewport,
  toPixelDelta,
  type PointPair,
} from "../core/viewport";
import { toContainerPoint, toPointerInput } from "./pointer";

interface PanCell {
  readonly pointerId: number | null;
  readonly x: number;
  readonly y: number;
}

interface EditCell {
  readonly pointerId: number | null;
}

interface TouchPosition {
  readonly clientX: number;
  readonly clientY: number;
}

const PINCH_TOUCHES = 2;

function toTouchPosition(event: PointerEvent): TouchPosition {
  return { clientX: event.clientX, clientY: event.clientY };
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
  const pan: { current: PanCell } = {
    current: { pointerId: null, x: 0, y: 0 },
  };
  const edit: { current: EditCell } = { current: { pointerId: null } };
  const touches = new Map<number, TouchPosition>();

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
    pan.current = { ...pan.current, pointerId: event.pointerId };
    pan.current = { ...pan.current, x: event.clientX };
    pan.current = { ...pan.current, y: event.clientY };
    container.setPointerCapture(event.pointerId);
  };

  const startEdit = (event: PointerEvent) => {
    const input = readInput(event);
    if (input === null || !controller.pointerDown(input)) return;
    edit.current = { ...edit.current, pointerId: event.pointerId };
    container.setPointerCapture(event.pointerId);
  };

  const movePan = (event: PointerEvent) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    core.setViewport(
      panViewport(
        page.viewport,
        pan.current.x - event.clientX,
        pan.current.y - event.clientY,
      ),
    );
    pan.current = { ...pan.current, x: event.clientX };
    pan.current = { ...pan.current, y: event.clientY };
  };

  const readTouchPair = (): PointPair | null => {
    const [first, second] = [...touches.values()];
    if (first === undefined || second === undefined) return null;
    return [
      toContainerPoint(first, container),
      toContainerPoint(second, container),
    ];
  };

  const isPinchPointer = (pointerId: number): boolean =>
    [...touches.keys()].slice(0, PINCH_TOUCHES).includes(pointerId);

  const startPinch = (event: PointerEvent) => {
    event.preventDefault();
    pan.current = { ...pan.current, pointerId: null };
    if (edit.current.pointerId === null) return;
    edit.current = { ...edit.current, pointerId: null };
    controller.cancel();
  };

  const downTouch = (event: PointerEvent): boolean => {
    if (event.pointerType !== "touch") return false;
    if (event.isPrimary) touches.clear();
    touches.set(event.pointerId, toTouchPosition(event));
    if (touches.size < PINCH_TOUCHES) return false;
    startPinch(event);
    return true;
  };

  const moveTouch = (event: PointerEvent): boolean => {
    if (!touches.has(event.pointerId)) return false;
    if (touches.size >= PINCH_TOUCHES && !isPinchPointer(event.pointerId)) {
      return true;
    }
    const from = readTouchPair();
    touches.set(event.pointerId, toTouchPosition(event));
    const to = readTouchPair();
    if (from === null || to === null) return false;
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page !== null) core.setViewport(pinchViewport(page.viewport, from, to));
    return true;
  };

  const resumePanWithRemainingTouch = () => {
    const [remaining] = [...touches.entries()];
    if (!isPanDraggable || remaining === undefined) return;
    const [pointerId, position] = remaining;
    pan.current = { ...pan.current, pointerId: pointerId };
    pan.current = { ...pan.current, x: position.clientX };
    pan.current = { ...pan.current, y: position.clientY };
  };

  const endTouch = (event: PointerEvent): boolean => {
    const wasPinching = touches.size >= PINCH_TOUCHES;
    if (!touches.delete(event.pointerId)) return false;
    if (!wasPinching) return false;
    if (touches.size === 1) resumePanWithRemainingTouch();
    return true;
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (downTouch(event)) return;
    if (isPanButton(event.button, isPanDraggable)) {
      startPan(event);
      return;
    }
    if (event.button === MOUSE.LEFT) startEdit(event);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (moveTouch(event)) return;
    if (pan.current.pointerId === event.pointerId) {
      movePan(event);
      return;
    }
    if (edit.current.pointerId !== event.pointerId) return;
    const input = readInput(event);
    if (input !== null) controller.pointerMove(input);
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (endTouch(event)) return;
    if (pan.current.pointerId === event.pointerId)
      pan.current = { ...pan.current, pointerId: null };
    if (edit.current.pointerId !== event.pointerId) return;
    edit.current = { ...edit.current, pointerId: null };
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
    if (endTouch(event)) return;
    if (pan.current.pointerId === event.pointerId)
      pan.current = { ...pan.current, pointerId: null };
    if (edit.current.pointerId !== event.pointerId) return;
    edit.current = { ...edit.current, pointerId: null };
    controller.cancel();
  };

  const handleBlur = () => {
    touches.clear();
    pan.current = { ...pan.current, pointerId: null };
    edit.current = { ...edit.current, pointerId: null };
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
    releaseCapture(edit.current.pointerId);
    releaseCapture(pan.current.pointerId);
    controller.cancel();
  };
}
