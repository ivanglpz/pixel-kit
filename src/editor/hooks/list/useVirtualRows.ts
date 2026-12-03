import type { RefObject, UIEvent } from "react";
import { useEffect, useState } from "react";

interface VirtualRows {
  start: number;
  end: number;
  totalHeight: number;
  handleScroll: (event: UIEvent<HTMLDivElement>) => void;
  scrollToIndex: (index: number) => void;
}

function revealRow(
  container: HTMLDivElement,
  index: number,
  rowHeight: number,
) {
  const top = index * rowHeight;
  const bottom = top + rowHeight;
  if (top < container.scrollTop) {
    container.scrollTo({ top });
    return;
  }
  if (bottom > container.scrollTop + container.clientHeight) {
    container.scrollTo({ top: bottom - container.clientHeight });
  }
}

function useVisibleCount(
  containerRef: RefObject<HTMLDivElement | null>,
  rowHeight: number,
): number {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;

    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      setVisibleCount(Math.ceil(entry.contentRect.height / rowHeight));
    });
    observer.observe(container);

    return () => observer.disconnect();
  }, [containerRef, rowHeight]);

  return visibleCount;
}

export function useVirtualRows(
  containerRef: RefObject<HTMLDivElement | null>,
  rowCount: number,
  rowHeight: number,
  overscan: number,
): VirtualRows {
  const [firstVisible, setFirstVisible] = useState(0);
  const visibleCount = useVisibleCount(containerRef, rowHeight);

  const lastStart = Math.max(0, rowCount - visibleCount - overscan);
  const start = Math.min(Math.max(0, firstVisible - overscan), lastStart);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    setFirstVisible(Math.floor(event.currentTarget.scrollTop / rowHeight));
  };

  const scrollToIndex = (index: number) => {
    const container = containerRef.current;
    if (container === null) return;
    revealRow(container, index, rowHeight);
  };

  return {
    start,
    end: Math.min(rowCount, start + visibleCount + overscan * 2),
    totalHeight: rowCount * rowHeight,
    handleScroll,
    scrollToIndex,
  };
}
