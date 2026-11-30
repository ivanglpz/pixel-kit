import { useEffect, type RefObject } from "react";

export function useRowFocus(
  containerRef: RefObject<HTMLDivElement | null>,
  focusedIndex: number | null,
  start: number,
  end: number,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (focusedIndex === null || container === null) return;
    const row = container.querySelector<HTMLElement>(
      `[data-row-index="${focusedIndex}"]`,
    );
    if (row === null || row === document.activeElement) return;
    row.focus({ preventScroll: true });
  }, [containerRef, focusedIndex, start, end]);
}
