import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useStore } from "@/hooks/useStore";
import {
  createListeners,
  type ExternalStore,
  type Listener,
} from "@/lib/store";
import {
  nextPlaybackTick,
  PLAYBACK_MS,
  playingScenes,
  VISIBILITY_THRESHOLDS,
  withRatio,
} from "@/features/marketing/utils/scene-playback";
import { useEffect, useId, useRef, useState } from "react";

interface PlaybackCell {
  readonly ratios: ReadonlyMap<string, number>;
  readonly playing: readonly string[];
}

const createCell = (): PlaybackCell => ({ ratios: new Map(), playing: [] });
const cell: { current: PlaybackCell } = { current: createCell() };
const listeners = createListeners({ storageEvents: false });

function reportRatio(id: string, ratio: number | null) {
  const ratios = withRatio(cell.current.ratios, id, ratio);
  const playing = playingScenes(ratios);
  if (playing.join() === cell.current.playing.join()) {
    cell.current = { ...cell.current, ratios };
    return;
  }
  cell.current = { ratios, playing };
  listeners.notify();
}

const NONE: readonly string[] = [];

const playbackStore: ExternalStore<readonly string[]> = {
  subscribe: (listener: Listener) => {
    const unsubscribe = listeners.subscribe(listener);
    document.addEventListener("visibilitychange", listener);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", listener);
    };
  },
  getSnapshot: () => (document.hidden ? NONE : cell.current.playing),
  getServerSnapshot: () => NONE,
};

export function useScenePlayback(total: number) {
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const playing = useStore(playbackStore);
  const isReducedMotion = usePrefersReducedMotion();
  const [tick, setTick] = useState(total);

  const isPlaying = !isReducedMotion && playing.includes(id);

  useEffect(() => {
    const target = containerRef.current;
    if (target === null) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) =>
          reportRatio(id, entry.isIntersecting ? entry.intersectionRatio : 0),
        ),
      { threshold: [...VISIBILITY_THRESHOLDS] },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      reportRatio(id, null);
    };
  }, [id]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(
      () => setTick((current) => nextPlaybackTick(current, total)),
      PLAYBACK_MS,
    );
    return () => clearInterval(interval);
  }, [isPlaying, total]);

  return {
    containerRef,
    tick: isReducedMotion ? total : Math.min(tick, total),
    isAnimated: !isReducedMotion,
  };
}
