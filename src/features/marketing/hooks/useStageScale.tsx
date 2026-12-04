import { useEffect, useRef, useState } from "react";

export function useStageScale(designWidth: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        setScale(entry.contentRect.width / designWidth);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [designWidth]);

  return { ref, scale };
}
