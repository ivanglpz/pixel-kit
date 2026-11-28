import {
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { CoreContext } from "../bridge/CoreContext";
import { getCurrentPage } from "../core/document";
import { applyWheel, panViewport, toPixelDelta } from "../core/viewport";
import { createRendererClient } from "../renderer/client";
import { connectCore } from "../renderer/connect-core";
import type { RendererSize } from "../renderer/protocol";
import { watchPixelRatio } from "./pixel-ratio";

export type NativeRendererStatus = "ready" | "unsupported" | "failed";

interface DragCell {
  pointerId: number | null;
  x: number;
  y: number;
}

interface RendererHealth {
  readonly attempt: number;
  readonly crashTimes: readonly number[];
}

const CANVAS_CLASS = "absolute inset-0 block h-full w-full";
const MAX_CRASHES = 3;
const CRASH_WINDOW_MS = 60_000;
const INITIAL_HEALTH: RendererHealth = { attempt: 0, crashTimes: [] };

function createLayer(isInteractive: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = isInteractive
    ? CANVAS_CLASS
    : `${CANVAS_CLASS} pointer-events-none`;
  return canvas;
}

function readSize(width: number, height: number): RendererSize {
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
    dpr: window.devicePixelRatio || 1,
  };
}

function registerCrash(health: RendererHealth, now: number): RendererHealth {
  return {
    attempt: health.attempt + 1,
    crashTimes: [
      ...health.crashTimes.filter((time) => now - time < CRASH_WINDOW_MS),
      now,
    ],
  };
}

function subscribeToNothing(): () => void {
  return () => undefined;
}

function canRenderInWorker(): boolean {
  return (
    typeof HTMLCanvasElement.prototype.transferControlToOffscreen === "function"
  );
}

function resolveStatus(
  isSupported: boolean,
  health: RendererHealth,
): NativeRendererStatus {
  if (!isSupported) return "unsupported";
  if (health.crashTimes.length >= MAX_CRASHES) return "failed";
  return "ready";
}

export function useNativeRenderer(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
) {
  const core = useContext(CoreContext);

  const [health, setHealth] = useState(INITIAL_HEALTH);

  const isSupported = useSyncExternalStore(
    subscribeToNothing,
    canRenderInWorker,
    () => true,
  );

  const status = resolveStatus(isSupported, health);

  const retry = () =>
    setHealth((previous) => ({
      attempt: previous.attempt + 1,
      crashTimes: [],
    }));

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null || status !== "ready") return;

    const content = createLayer(false);
    const overlay = createLayer(true);
    container.append(content, overlay);

    const client = createRendererClient(
      content,
      overlay,
      readSize(container.clientWidth, container.clientHeight),
      () => setHealth((previous) => registerCrash(previous, Date.now())),
    );

    const stopCore = connectCore(core, client);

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
          anchor: { x: event.offsetX, y: event.offsetY },
          isZoom: event.ctrlKey || event.metaKey,
        }),
      );
    };
    overlay.addEventListener("wheel", handleWheel, { passive: false });

    // Único punto mutable del arrastre: el puntero activo y su última posición.
    const drag: DragCell = { pointerId: null, x: 0, y: 0 };

    const handlePointerDown = (event: PointerEvent) => {
      drag.pointerId = event.pointerId;
      drag.x = event.clientX;
      drag.y = event.clientY;
      overlay.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (drag.pointerId !== event.pointerId) return;
      const page = getCurrentPage(core.getSnapshot().doc);
      if (page === null) return;
      core.setViewport(
        panViewport(
          page.viewport,
          drag.x - event.clientX,
          drag.y - event.clientY,
        ),
      );
      drag.x = event.clientX;
      drag.y = event.clientY;
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (drag.pointerId !== event.pointerId) return;
      drag.pointerId = null;
    };

    if (isPanDraggable) {
      overlay.addEventListener("pointerdown", handlePointerDown);
      overlay.addEventListener("pointermove", handlePointerMove);
      overlay.addEventListener("pointerup", handlePointerEnd);
      overlay.addEventListener("pointercancel", handlePointerEnd);
    }

    const resizeToContainer = () =>
      client.resize(readSize(container.clientWidth, container.clientHeight));

    const observer = new ResizeObserver(resizeToContainer);
    observer.observe(container);
    const stopWatchingPixelRatio = watchPixelRatio(resizeToContainer);

    return () => {
      stopWatchingPixelRatio();
      observer.disconnect();
      overlay.removeEventListener("wheel", handleWheel);
      overlay.removeEventListener("pointerdown", handlePointerDown);
      overlay.removeEventListener("pointermove", handlePointerMove);
      overlay.removeEventListener("pointerup", handlePointerEnd);
      overlay.removeEventListener("pointercancel", handlePointerEnd);
      stopCore();
      client.dispose();
      content.remove();
      overlay.remove();
    };
  }, [containerRef, core, status, health.attempt, isPanDraggable]);

  return { status, retry };
}
