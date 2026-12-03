import { useEffect, useState, type RefObject, type UIEvent } from "react";
import {
  columnsFor,
  rowOfItem,
  rowOffsets,
  rowWindow,
  stickyHeaderRow,
  type PickerRow,
} from "./virtual-grid";

interface VirtualGridLayout {
  readonly cellWidth: number;
  readonly cellRowHeight: number;
  readonly gap: number;
  readonly overscan: number;
}

interface ElementSize {
  readonly width: number;
  readonly height: number;
}

const EMPTY_SIZE: ElementSize = { width: 0, height: 0 };

function useElementSize(
  containerRef: RefObject<HTMLDivElement | null>,
): ElementSize {
  const [size, setSize] = useState(EMPTY_SIZE);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  return size;
}

function useGridScroll(containerRef: RefObject<HTMLDivElement | null>) {
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  };

  const scrollTo = (top: number) => {
    const container = containerRef.current;
    if (container === null) return;
    container.scrollTo({ top });
    setScrollTop(top);
  };

  const scrollToRow = (offsets: readonly number[], rowIndex: number) => {
    const container = containerRef.current;
    if (container === null) return;
    const top = offsets[rowIndex];
    const bottom = offsets[rowIndex + 1];
    if (top === undefined || bottom === undefined) return;
    if (top < container.scrollTop) {
      scrollTo(top);
      return;
    }
    if (bottom > container.scrollTop + container.clientHeight) {
      scrollTo(bottom - container.clientHeight);
    }
  };

  return { scrollTop, handleScroll, scrollTo, scrollToRow };
}

function useFocusCell(
  containerRef: RefObject<HTMLDivElement | null>,
  focusedIndex: number | null,
  start: number,
  end: number,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (focusedIndex === null || container === null) return;
    const cell = container.querySelector<HTMLElement>(
      `[data-item-index="${focusedIndex}"]`,
    );
    if (cell === null || cell === document.activeElement) return;
    cell.focus({ preventScroll: true });
  }, [containerRef, focusedIndex, start, end]);
}

export function useVirtualGrid(
  containerRef: RefObject<HTMLDivElement | null>,
  layout: VirtualGridLayout,
  buildRows: (columns: number) => readonly PickerRow[],
  focusedIndex: number | null,
) {
  const size = useElementSize(containerRef);
  const scroll = useGridScroll(containerRef);

  const columns = columnsFor(size.width, layout.cellWidth, layout.gap);
  const rows = buildRows(columns);
  const offsets = rowOffsets(rows, layout.cellRowHeight);
  const { start, end } = rowWindow(
    offsets,
    scroll.scrollTop,
    size.height,
    layout.overscan,
  );
  const pageRows = Math.max(1, Math.floor(size.height / layout.cellRowHeight));

  const scrollToItem = (index: number) => {
    const rowIndex = rowOfItem(rows, index);
    if (rowIndex !== null) scroll.scrollToRow(offsets, rowIndex);
  };

  useFocusCell(containerRef, focusedIndex, start, end);

  return {
    columns,
    rows,
    offsets,
    start,
    end,
    totalHeight: offsets[offsets.length - 1],
    pageRows,
    stickyRow: stickyHeaderRow(rows, offsets, scroll.scrollTop),
    scrollTop: scroll.scrollTop,
    handleScroll: scroll.handleScroll,
    scrollToItem,
    scrollToTop: () => scroll.scrollTo(0),
  };
}
