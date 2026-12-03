import { useEffect, useEffectEvent, type RefObject } from "react";

export function useScrollToRowOnMount(
  containerRef: RefObject<HTMLDivElement | null>,
  index: number | null,
  rowHeight: number,
) {
  const scrollToRow = useEffectEvent(() => {
    const container = containerRef.current;
    if (container === null || index === null) return;
    const centered =
      index * rowHeight - (container.clientHeight - rowHeight) / 2;
    container.scrollTo({ top: Math.max(0, centered) });
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => scrollToRow());
    return () => cancelAnimationFrame(frame);
  }, []);
}
