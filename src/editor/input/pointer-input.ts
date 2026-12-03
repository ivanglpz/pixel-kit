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

interface Cell<T> {
  readonly get: () => T;
  readonly set: (value: T) => void;
}

interface TouchStore {
  readonly has: (pointerId: number) => boolean;
  readonly set: (pointerId: number, position: TouchPosition) => void;
  readonly remove: (pointerId: number) => boolean;
  readonly clear: () => void;
  readonly count: () => number;
  readonly positions: () => readonly TouchPosition[];
  readonly ids: () => readonly number[];
  readonly entries: () => readonly (readonly [number, TouchPosition])[];
}

function createCell<T>(initial: T): Cell<T> {
  const state: { current: T } = { current: initial };
  return {
    get: () => state.current,
    set: (value) => {
      state.current = value;
    },
  };
}

function createTouchStore(): TouchStore {
  const touches = new Map<number, TouchPosition>();
  return {
    has: (pointerId) => touches.has(pointerId),
    set: (pointerId, position) => {
      touches.set(pointerId, position);
    },
    remove: (pointerId) => touches.delete(pointerId),
    clear: () => touches.clear(),
    count: () => touches.size,
    positions: () => [...touches.values()],
    ids: () => [...touches.keys()],
    entries: () => [...touches.entries()],
  };
}

interface PointerContext {
  readonly container: HTMLElement;
  readonly core: EditorCore;
  readonly controller: InputController;
  readonly isPanDraggable: boolean;
  readonly pan: Cell<PanCell>;
  readonly edit: Cell<EditCell>;
  readonly touches: TouchStore;
}

function readInput(context: PointerContext, event: MouseEvent) {
  const page = getCurrentPage(context.core.getSnapshot().doc);
  if (page === null) return null;
  return toPointerInput(event, context.container, page.viewport);
}

function createWheelHandler(context: PointerContext) {
  const { container, core } = context;
  return (event: WheelEvent) => {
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
}

function startPan(context: PointerContext, event: PointerEvent) {
  event.preventDefault();
  context.pan.set({
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  });
  context.container.setPointerCapture(event.pointerId);
}

function startEdit(context: PointerContext, event: PointerEvent) {
  const input = readInput(context, event);
  if (input === null || !context.controller.pointerDown(input)) return;
  context.edit.set({ pointerId: event.pointerId });
  context.container.setPointerCapture(event.pointerId);
}

function movePan(context: PointerContext, event: PointerEvent) {
  const { core, pan } = context;
  const page = getCurrentPage(core.getSnapshot().doc);
  if (page === null) return;
  core.setViewport(
    panViewport(
      page.viewport,
      pan.get().x - event.clientX,
      pan.get().y - event.clientY,
    ),
  );
  pan.set({ ...pan.get(), x: event.clientX, y: event.clientY });
}

function endPan(context: PointerContext, pointerId: number) {
  if (context.pan.get().pointerId === pointerId) {
    context.pan.set({ ...context.pan.get(), pointerId: null });
  }
}

function readTouchPair(context: PointerContext): PointPair | null {
  const [first, second] = context.touches.positions();
  if (first === undefined || second === undefined) return null;
  return [
    toContainerPoint(first, context.container),
    toContainerPoint(second, context.container),
  ];
}

function isPinchPointer(context: PointerContext, pointerId: number): boolean {
  return context.touches.ids().slice(0, PINCH_TOUCHES).includes(pointerId);
}

function startPinch(context: PointerContext, event: PointerEvent) {
  event.preventDefault();
  context.pan.set({ ...context.pan.get(), pointerId: null });
  if (context.edit.get().pointerId === null) return;
  context.edit.set({ pointerId: null });
  context.controller.cancel();
}

function downTouch(context: PointerContext, event: PointerEvent): boolean {
  const { touches } = context;
  if (event.pointerType !== "touch") return false;
  if (event.isPrimary) touches.clear();
  touches.set(event.pointerId, toTouchPosition(event));
  if (touches.count() < PINCH_TOUCHES) return false;
  startPinch(context, event);
  return true;
}

function moveTouch(context: PointerContext, event: PointerEvent): boolean {
  const { core, touches } = context;
  if (!touches.has(event.pointerId)) return false;
  if (
    touches.count() >= PINCH_TOUCHES &&
    !isPinchPointer(context, event.pointerId)
  ) {
    return true;
  }
  const from = readTouchPair(context);
  touches.set(event.pointerId, toTouchPosition(event));
  const to = readTouchPair(context);
  if (from === null || to === null) return false;
  const page = getCurrentPage(core.getSnapshot().doc);
  if (page !== null) core.setViewport(pinchViewport(page.viewport, from, to));
  return true;
}

function resumePanWithRemainingTouch(context: PointerContext) {
  const [remaining] = context.touches.entries();
  if (!context.isPanDraggable || remaining === undefined) return;
  const [pointerId, position] = remaining;
  context.pan.set({
    pointerId,
    x: position.clientX,
    y: position.clientY,
  });
}

function endTouch(context: PointerContext, event: PointerEvent): boolean {
  const { touches } = context;
  const wasPinching = touches.count() >= PINCH_TOUCHES;
  if (!touches.remove(event.pointerId)) return false;
  if (!wasPinching) return false;
  if (touches.count() === 1) resumePanWithRemainingTouch(context);
  return true;
}

function createDownHandler(context: PointerContext) {
  return (event: PointerEvent) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (downTouch(context, event)) return;
    if (isPanButton(event.button, context.isPanDraggable)) {
      startPan(context, event);
      return;
    }
    if (event.button === MOUSE.LEFT) startEdit(context, event);
  };
}

function createMoveHandler(context: PointerContext) {
  return (event: PointerEvent) => {
    if (moveTouch(context, event)) return;
    if (context.pan.get().pointerId === event.pointerId) {
      movePan(context, event);
      return;
    }
    if (context.edit.get().pointerId !== event.pointerId) return;
    const input = readInput(context, event);
    if (input !== null) context.controller.pointerMove(input);
  };
}

function createUpHandler(context: PointerContext) {
  return (event: PointerEvent) => {
    if (endTouch(context, event)) return;
    endPan(context, event.pointerId);
    if (context.edit.get().pointerId !== event.pointerId) return;
    context.edit.set({ pointerId: null });
    const input = readInput(context, event);
    if (input === null) context.controller.cancel();
    else context.controller.pointerUp(input);
  };
}

function createCancelHandler(context: PointerContext) {
  return (event: PointerEvent) => {
    if (endTouch(context, event)) return;
    endPan(context, event.pointerId);
    if (context.edit.get().pointerId !== event.pointerId) return;
    context.edit.set({ pointerId: null });
    context.controller.cancel();
  };
}

function createDoubleClickHandler(context: PointerContext) {
  return (event: MouseEvent) => {
    if (event.button !== MOUSE.LEFT) return;
    const input = readInput(context, event);
    if (input !== null) context.controller.doubleClick(input);
  };
}

function createBlurHandler(context: PointerContext) {
  return () => {
    context.touches.clear();
    context.pan.set({ ...context.pan.get(), pointerId: null });
    context.edit.set({ pointerId: null });
    context.controller.cancel();
  };
}

function releaseCapture(container: HTMLElement, pointerId: number | null) {
  if (pointerId !== null && container.hasPointerCapture(pointerId)) {
    container.releasePointerCapture(pointerId);
  }
}

interface PointerHandlers {
  readonly wheel: (event: WheelEvent) => void;
  readonly down: (event: PointerEvent) => void;
  readonly move: (event: PointerEvent) => void;
  readonly up: (event: PointerEvent) => void;
  readonly doubleClick: (event: MouseEvent) => void;
  readonly cancel: (event: PointerEvent) => void;
  readonly blur: () => void;
}

function createHandlers(context: PointerContext): PointerHandlers {
  return {
    wheel: createWheelHandler(context),
    down: createDownHandler(context),
    move: createMoveHandler(context),
    up: createUpHandler(context),
    doubleClick: createDoubleClickHandler(context),
    cancel: createCancelHandler(context),
    blur: createBlurHandler(context),
  };
}

function listen(container: HTMLElement, handlers: PointerHandlers) {
  container.addEventListener("wheel", handlers.wheel, { passive: false });
  container.addEventListener("pointerdown", handlers.down);
  container.addEventListener("pointermove", handlers.move);
  container.addEventListener("pointerup", handlers.up);
  container.addEventListener("dblclick", handlers.doubleClick);
  container.addEventListener("pointercancel", handlers.cancel);
  container.addEventListener("lostpointercapture", handlers.cancel);
  window.addEventListener("blur", handlers.blur);
}

function unlisten(container: HTMLElement, handlers: PointerHandlers) {
  container.removeEventListener("wheel", handlers.wheel);
  container.removeEventListener("pointerdown", handlers.down);
  container.removeEventListener("pointermove", handlers.move);
  container.removeEventListener("pointerup", handlers.up);
  container.removeEventListener("dblclick", handlers.doubleClick);
  container.removeEventListener("pointercancel", handlers.cancel);
  container.removeEventListener("lostpointercapture", handlers.cancel);
  window.removeEventListener("blur", handlers.blur);
}

export function attachPointerInput(
  container: HTMLElement,
  core: EditorCore,
  controller: InputController,
  isPanDraggable: boolean,
): () => void {
  const context: PointerContext = {
    container,
    core,
    controller,
    isPanDraggable,
    pan: createCell<PanCell>({ pointerId: null, x: 0, y: 0 }),
    edit: createCell<EditCell>({ pointerId: null }),
    touches: createTouchStore(),
  };
  const handlers = createHandlers(context);
  listen(container, handlers);
  return () => {
    unlisten(container, handlers);
    releaseCapture(container, context.edit.get().pointerId);
    releaseCapture(container, context.pan.get().pointerId);
    controller.cancel();
  };
}
