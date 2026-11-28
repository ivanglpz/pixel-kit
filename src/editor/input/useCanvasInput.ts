import { useContext, useEffect, type RefObject } from "react";
import { CoreContext } from "../bridge/CoreContext";
import { MOUSE } from "../constants/mouse";
import { getCurrentPage } from "../core/document";
import { applyWheel, panViewport, toPixelDelta } from "../core/viewport";
import { toContainerPoint } from "./pointer";

interface PanCell {
  pointerId: number | null;
  x: number;
  y: number;
}

function isPanButton(button: number, isPanDraggable: boolean): boolean {
  return button === MOUSE.WHEEL || (isPanDraggable && button === MOUSE.LEFT);
}

export function useCanvasInput(
  containerRef: RefObject<HTMLDivElement | null>,
  isPanDraggable: boolean,
) {
  const core = useContext(CoreContext);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || core === null) return;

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

    // Único punto mutable del paneo: el puntero activo y su última posición.
    const pan: PanCell = { pointerId: null, x: 0, y: 0 };

    const handlePointerDown = (event: PointerEvent) => {
      if (!isPanButton(event.button, isPanDraggable)) return;
      event.preventDefault();
      pan.pointerId = event.pointerId;
      pan.x = event.clientX;
      pan.y = event.clientY;
      container.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (pan.pointerId !== event.pointerId) return;
      const page = getCurrentPage(core.getSnapshot().doc);
      if (page === null) return;
      core.setViewport(
        panViewport(
          page.viewport,
          pan.x - event.clientX,
          pan.y - event.clientY,
        ),
      );
      pan.x = event.clientX;
      pan.y = event.clientY;
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (pan.pointerId !== event.pointerId) return;
      pan.pointerId = null;
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("pointerdown", handlePointerDown);
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerup", handlePointerEnd);
    container.addEventListener("pointercancel", handlePointerEnd);

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerup", handlePointerEnd);
      container.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [containerRef, core, isPanDraggable]);
}
