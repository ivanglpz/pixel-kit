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

function followPointer(container: HTMLElement, clientY: number): number {
  container.scrollBy({ top: autoScrollStep(container, clientY) });
  return contentY(container, clientY);
}

function withPointerY(
  current: DragState | null,
  pointerY: number,
): DragState | null {
  if (current === null || current.pointerY === pointerY) return current;
  return { ...current, pointerY };
}

function attachDragListeners(
  onPointerY: (clientY: number) => void,
  onFrame: () => void,
  onEnd: (shouldDrop: boolean) => void,
): () => void {
  const state = { current: 0 };
  const tick = () => {
    onFrame();
    state.current = requestAnimationFrame(tick);
  };
  state.current = requestAnimationFrame(tick);

  const handlePointerMove = (event: PointerEvent) => {
    onPointerY(event.clientY);
  };
  const handlePointerUp = () => onEnd(true);
  const handlePointerCancel = () => onEnd(false);

  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerCancel);

  return () => {
    cancelAnimationFrame(state.current);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
    window.removeEventListener("pointercancel", handlePointerCancel);
  };
}

function dropOn(
  drag: DragState | null,
  drop: LayerDrop | null,
  onDrop: (nodeId: string, index: number) => void,
) {
  if (drag === null || drop === null || drop.isCurrent) return;
  onDrop(drag.nodeId, drop.index);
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
    const pointerY = followPointer(container, clientYRef.current);
    setDrag((current) => withPointerY(current, pointerY));
  });

  const handleEnd = useEffectEvent((shouldDrop: boolean) => {
    if (shouldDrop) dropOn(drag, drop, onDrop);
    setDrag(null);
  });

  useEffect(() => {
    if (!isDragging) return;
    return attachDragListeners(
      (clientY) => {
        clientYRef.current = clientY;
      },
      () => handleFrame(),
      (shouldDrop) => handleEnd(shouldDrop),
    );
  }, [isDragging]);

  return { draggedId: drag?.nodeId ?? null, drop, startDrag };
}
