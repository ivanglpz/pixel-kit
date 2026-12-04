import {
  fitScale,
  type HeroSize,
  type HeroViewport,
} from "@/features/marketing/utils/hero-script";
import { useEffect, useRef, useState, type RefObject } from "react";

interface FitScaleState {
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly scale: number | null;
}

export function resolveScale(
  viewport: HeroViewport | null,
  size: HeroSize,
): number | null {
  return viewport === null ? null : fitScale(viewport, size);
}

export function useFitScale(size: HeroSize): FitScaleState {
  const ref = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<HeroViewport | null>(null);

  useEffect(() => {
    const target = ref.current;
    if (target === null) return;
    const observer = new ResizeObserver((entries) =>
      entries.forEach((entry) =>
        setViewport({
          w: entry.contentRect.width,
          h: entry.contentRect.height,
        }),
      ),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return {
    ref,
    scale: resolveScale(viewport, size),
  };
}
