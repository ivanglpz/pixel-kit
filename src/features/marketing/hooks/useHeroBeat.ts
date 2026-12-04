import {
  HERO_BEAT_MS,
  HERO_INITIAL_BEAT,
  nextBeat,
  type HeroBeat,
} from "@/features/marketing/utils/hero-script";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useEffect, useRef, useState, type RefObject } from "react";

interface HeroBeatState {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly beat: HeroBeat;
  readonly isAnimated: boolean;
}

export function resolveBeat(
  beat: HeroBeat,
  isReducedMotion: boolean,
): HeroBeat {
  return isReducedMotion ? HERO_INITIAL_BEAT : beat;
}

export function useHeroBeat(): HeroBeatState {
  const containerRef = useRef<HTMLDivElement>(null);
  const isReducedMotion = usePrefersReducedMotion();
  const [isVisible, setIsVisible] = useState(false);
  const [beat, setBeat] = useState<HeroBeat>(HERO_INITIAL_BEAT);

  useEffect(() => {
    const target = containerRef.current;
    if (target === null) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => setIsVisible(entry.isIntersecting)),
      { threshold: 0.3 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isReducedMotion || !isVisible) return;
    const interval = setInterval(() => {
      if (!document.hidden) setBeat(nextBeat);
    }, HERO_BEAT_MS);
    return () => clearInterval(interval);
  }, [isReducedMotion, isVisible]);

  return {
    containerRef,
    beat: resolveBeat(beat, isReducedMotion),
    isAnimated: !isReducedMotion,
  };
}
