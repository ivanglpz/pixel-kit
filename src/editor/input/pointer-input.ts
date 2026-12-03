import { MOUSE } from "../constants/mouse";
import { getCurrentPage } from "../core/document";
import type { InputController } from "../core/interaction/controller";
import type { PointerInput } from "../core/interaction/input";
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

interface TouchPosition {
  readonly clientX: number;
  readonly clientY: number;
}

interface PanDelta {
  readonly dx: number;
  readonly dy: number;
}

interface PanTracker {
  readonly activeId: () => number | null;
  readonly begin: (pointerId: number, x: number, y: number) => void;
  readonly advance: (x: number, y: number) => PanDelta;
  readonly release: () => void;
}

interface EditTracker {
  readonly activeId: () => number | null;
  readonly begin: (pointerId: number) => void;
  readonly release: () => void;
}

interface TouchTracker {
  readonly size: () => number;
  readonly has: (pointerId: number) => boolean;
  readonly set: (pointerId: number, position: TouchPosition) => void;
  readonly remove: (pointerId: number) => boolean;
  readonly clear: () => void;
  readonly isPinchPointer: (pointerId: number) => boolean;
  readonly firstTwo: () => readonly [TouchPosition, TouchPosition] | null;
  readonly first: () => readonly [number, TouchPosition] | null;
}

interface PointerContext {
  readonly container: HTMLElement;
  readonly core: EditorCore;
  readonly controller: InputController;
  readonly isPanDraggable: boolean;
  readonly pan: PanTracker;
  readonly edit: EditTracker;
  readonly touches: TouchTracker;
}

const PINCH_TOUCHES = 2;

function toTouchPosition(event: PointerEvent): TouchPosition {
  return { clientX: event.clientX, clientY: event.clientY };
}

function isPanButton(button: number, isPanDraggable: boolean): boolean {
  return button === MOUSE.WHEEL || (isPanDraggable && button === MOUSE.LEFT);
}

function createPanTracker(): PanTracker {
  const cell: { current: PanCell } = {
    current: { pointerId: null, x: 0, y: 0 },
  };

  return {
    activeId: () => cell.current.pointerId,
    begin: (pointerId, x, y) => {
      cell.current = { pointerId, x, y };
    },
    advance: (x, y) => {
      const delta = { dx: cell.current.x - x, dy: cell.current.y - y };
      cell.current = { ...cell.current, x, y };
      return delta;
    },
    release: () => {
      cell.current = { ...cell.current, pointerId: null };
    },
  };
}

function createEditTracker(): EditTracker {
  const cell: { current: number | null } = { current: null };

  return {
    activeId: () => cell.current,
    begin: (pointerId) => {
      cell.current = pointerId;
    },
    release: () => {
      cell.current = null;
    },
  };
}

function createTouchTracker(): TouchTracker {
  const positions = new Map<number, TouchPosition>();

  return {
    size: () => positions.size,
    has: (pointerId) => positions.has(pointerId),
    set: (pointerId, position) => {
      positions.set(pointerId, position);
    },
    remove: (pointerId) => positions.delete(pointerId),
    clear: () => positions.clear(),
    isPinchPointer: (pointerId) =>
      [...positions.keys()].slice(0, PINCH_TOUCHES).includes(pointerId),
    firstTwo: () => {
      const [first, second] = [...positions.values()];
      return first === undefined || second === undefined
        ? null
        : [first, second];
    },
    first: () => [...positions.entries()][0] ?? null,
  };
}

function createPointerContext(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  isPanDraggable: boolean,
): PointerContext {
  return {
    container,
    core,
    controller,
    isPanDraggable,
    pan: createPanTracker(),
    edit: createEditTracker(),
    touches: createTouchTracker(),
  };
}

function readInput(
  ctx: PointerContext,
  event: MouseEvent,
): PointerInput | null {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return null;
  return toPointerInput(event, ctx.container, page.viewport);
}

function handleWheel(ctx: PointerContext, event: WheelEvent) {
  event.preventDefault();
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const { container } = ctx;
  ctx.core.setViewport(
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
}

function startPan(ctx: PointerContext, event: PointerEvent) {
  event.preventDefault();
  ctx.pan.begin(event.pointerId, event.clientX, event.clientY);
  ctx.container.setPointerCapture(event.pointerId);
}

function startEdit(ctx: PointerContext, event: PointerEvent) {
  const input = readInput(ctx, event);
  if (input === null || !ctx.controller.pointerDown(input)) return;
  ctx.edit.begin(event.pointerId);
  ctx.container.setPointerCapture(event.pointerId);
}

function movePan(ctx: PointerContext, event: PointerEvent) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const { dx, dy } = ctx.pan.advance(event.clientX, event.clientY);
  ctx.core.setViewport(panViewport(page.viewport, dx, dy));
}

function readTouchPair(ctx: PointerContext): PointPair | null {
  const pair = ctx.touches.firstTwo();
  if (pair === null) return null;
  return [
    toContainerPoint(pair[0], ctx.container),
    toContainerPoint(pair[1], ctx.container),
  ];
}

function startPinch(ctx: PointerContext, event: PointerEvent) {
  event.preventDefault();
  ctx.pan.release();
  if (ctx.edit.activeId() === null) return;
  ctx.edit.release();
  ctx.controller.cancel();
}

function downTouch(ctx: PointerContext, event: PointerEvent): boolean {
  if (event.pointerType !== "touch") return false;
  if (event.isPrimary) ctx.touches.clear();
  ctx.touches.set(event.pointerId, toTouchPosition(event));
  if (ctx.touches.size() < PINCH_TOUCHES) return false;
  startPinch(ctx, event);
  return true;
}

function moveTouch(ctx: PointerContext, event: PointerEvent): boolean {
  const { touches } = ctx;
  if (!touches.has(event.pointerId)) return false;
  if (
    touches.size() >= PINCH_TOUCHES &&
    !touches.isPinchPointer(event.pointerId)
  ) {
    return true;
  }
  const from = readTouchPair(ctx);
  touches.set(event.pointerId, toTouchPosition(event));
  const to = readTouchPair(ctx);
  if (from === null || to === null) return false;
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page !== null)
    ctx.core.setViewport(pinchViewport(page.viewport, from, to));
  return true;
}

function resumePanWithRemainingTouch(ctx: PointerContext) {
  const remaining = ctx.touches.first();
  if (!ctx.isPanDraggable || remaining === null) return;
  const [pointerId, position] = remaining;
  ctx.pan.begin(pointerId, position.clientX, position.clientY);
}

function endTouch(ctx: PointerContext, event: PointerEvent): boolean {
  const wasPinching = ctx.touches.size() >= PINCH_TOUCHES;
  if (!ctx.touches.remove(event.pointerId)) return false;
  if (!wasPinching) return false;
  if (ctx.touches.size() === 1) resumePanWithRemainingTouch(ctx);
  return true;
}

function handlePointerDown(ctx: PointerContext, event: PointerEvent) {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  if (downTouch(ctx, event)) return;
  if (isPanButton(event.button, ctx.isPanDraggable)) {
    startPan(ctx, event);
    return;
  }
  if (event.button === MOUSE.LEFT) startEdit(ctx, event);
}

function handlePointerMove(ctx: PointerContext, event: PointerEvent) {
  if (moveTouch(ctx, event)) return;
  if (ctx.pan.activeId() === event.pointerId) {
    movePan(ctx, event);
    return;
  }
  if (ctx.edit.activeId() !== event.pointerId) return;
  const input = readInput(ctx, event);
  if (input !== null) ctx.controller.pointerMove(input);
}

function handlePointerUp(ctx: PointerContext, event: PointerEvent) {
  if (endTouch(ctx, event)) return;
  if (ctx.pan.activeId() === event.pointerId) ctx.pan.release();
  if (ctx.edit.activeId() !== event.pointerId) return;
  ctx.edit.release();
  const input = readInput(ctx, event);
  if (input === null) ctx.controller.cancel();
  else ctx.controller.pointerUp(input);
}

function handleDoubleClick(ctx: PointerContext, event: MouseEvent) {
  if (event.button !== MOUSE.LEFT) return;
  const input = readInput(ctx, event);
  if (input !== null) ctx.controller.doubleClick(input);
}

function handlePointerCancel(ctx: PointerContext, event: PointerEvent) {
  if (endTouch(ctx, event)) return;
  if (ctx.pan.activeId() === event.pointerId) ctx.pan.release();
  if (ctx.edit.activeId() !== event.pointerId) return;
  ctx.edit.release();
  ctx.controller.cancel();
}

function handleBlur(ctx: PointerContext) {
  ctx.touches.clear();
  ctx.pan.release();
  ctx.edit.release();
  ctx.controller.cancel();
}

function releaseCapture(container: HTMLElement, pointerId: number | null) {
  if (pointerId !== null && container.hasPointerCapture(pointerId)) {
    container.releasePointerCapture(pointerId);
  }
}

function bindPointerListeners(ctx: PointerContext): () => void {
  const { container } = ctx;
  const onWheel = (event: WheelEvent) => handleWheel(ctx, event);
  const onDown = (event: PointerEvent) => handlePointerDown(ctx, event);
  const onMove = (event: PointerEvent) => handlePointerMove(ctx, event);
  const onUp = (event: PointerEvent) => handlePointerUp(ctx, event);
  const onDoubleClick = (event: MouseEvent) => handleDoubleClick(ctx, event);
  const onCancel = (event: PointerEvent) => handlePointerCancel(ctx, event);
  const onBlur = () => handleBlur(ctx);

  container.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("pointerdown", onDown);
  container.addEventListener("pointermove", onMove);
  container.addEventListener("pointerup", onUp);
  container.addEventListener("dblclick", onDoubleClick);
  container.addEventListener("pointercancel", onCancel);
  container.addEventListener("lostpointercapture", onCancel);
  window.addEventListener("blur", onBlur);

  return () => {
    container.removeEventListener("wheel", onWheel);
    container.removeEventListener("pointerdown", onDown);
    container.removeEventListener("pointermove", onMove);
    container.removeEventListener("pointerup", onUp);
    container.removeEventListener("dblclick", onDoubleClick);
    container.removeEventListener("pointercancel", onCancel);
    container.removeEventListener("lostpointercapture", onCancel);
    window.removeEventListener("blur", onBlur);
    releaseCapture(container, ctx.edit.activeId());
    releaseCapture(container, ctx.pan.activeId());
    ctx.controller.cancel();
  };
}

export function attachPointerInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  isPanDraggable: boolean,
): () => void {
  return bindPointerListeners(
    createPointerContext(container, core, controller, isPanDraggable),
  );
}
