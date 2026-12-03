import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  findLayerDrop,
  type FlatLayer,
  type LayerDrop,
} from "../utils/layer-tree";

interface DragState {
  readonly nodeId: string;
  readonly pointerY: number;
}

interface LayerDrag {
  draggedId: string | null;
  drop: LayerDrop | null;
  startDrag: (nodeId: string, event: ReactPointerEvent) => void;
}

const PRIMARY_BUTTON = 0;
const AUTO_SCROLL_EDGE = 24;
const AUTO_SCROLL_STEP = 8;

function contentY(container: HTMLElement, clientY: number): number {
  return clientY - container.getBoundingClientRect().top + container.scrollTop;
}

function autoScrollStep(container: HTMLElement, clientY: number): number {
  const { top, bottom } = container.getBoundingClientRect();
  if (clientY < top + AUTO_SCROLL_EDGE) return -AUTO_SCROLL_STEP;
  if (clientY > bottom - AUTO_SCROLL_EDGE) return AUTO_SCROLL_STEP;
  return 0;
}

export function useLayerDrag(
  rows: readonly FlatLayer[],
  containerRef: RefObject<HTMLDivElement | null>,
  onDrop: (nodeId: string, index: number) => void,
): LayerDrag {
  const [drag, setDrag] = useState<DragState | null>(null);
  const clientYRef = useRef(0);

  const drop =
    drag === null ? null : findLayerDrop(rows, drag.nodeId, drag.pointerY);
  const isDragging = drag !== null;

  const startDrag = (nodeId: string, event: ReactPointerEvent) => {
    const container = containerRef.current;
    if (event.button !== PRIMARY_BUTTON || container === null) return;
    event.preventDefault();
    event.stopPropagation();
    clientYRef.current = event.clientY;
    setDrag({ nodeId, pointerY: contentY(container, event.clientY) });
  };

  const handleFrame = useEffectEvent(() => {
    const container = containerRef.current;
    if (container === null) return;
    container.scrollBy({
      top: autoScrollStep(container, clientYRef.current),
    });
    const pointerY = contentY(container, clientYRef.current);
    setDrag((current) =>
      current === null || current.pointerY === pointerY
        ? current
        : { ...current, pointerY },
    );
  });

  const handleEnd = useEffectEvent((shouldDrop: boolean) => {
    if (shouldDrop && drag !== null && drop !== null && !drop.isCurrent) {
      onDrop(drag.nodeId, drop.index);
    }
    setDrag(null);
  });

  useEffect(() => {
    if (!isDragging) return;

    const state = { current: 0 };
    const tick = () => {
      handleFrame();
      state.current = requestAnimationFrame(tick);
    };
    state.current = requestAnimationFrame(tick);

    const handlePointerMove = (event: PointerEvent) => {
      clientYRef.current = event.clientY;
    };
    const handlePointerUp = () => handleEnd(true);
    const handlePointerCancel = () => handleEnd(false);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      cancelAnimationFrame(state.current);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [isDragging]);

  return { draggedId: drag?.nodeId ?? null, drop, startDrag };
}
