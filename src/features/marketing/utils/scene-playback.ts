import { SCENE_TICK_MS } from "./clip-scene";

export const PLAYBACK_STEP = 4;
export const PLAYBACK_MS = SCENE_TICK_MS * PLAYBACK_STEP;
export const MAX_PLAYING_SCENES = 2;
export const PLAYING_RATIO = 0.6;
export const VISIBILITY_THRESHOLDS: readonly number[] = [
  0,
  0.25,
  0.5,
  PLAYING_RATIO,
  0.8,
  1,
];

export function playingScenes(
  ratios: ReadonlyMap<string, number>,
): readonly string[] {
  return [...ratios]
    .filter(([, ratio]) => ratio >= PLAYING_RATIO)
    .sort(([, a], [, b]) => b - a)
    .slice(0, MAX_PLAYING_SCENES)
    .map(([id]) => id);
}

export function nextPlaybackTick(current: number, total: number): number {
  return current >= total ? 0 : Math.min(current + PLAYBACK_STEP, total);
}

export function withRatio(
  ratios: ReadonlyMap<string, number>,
  id: string,
  ratio: number | null,
): ReadonlyMap<string, number> {
  const next = new Map(ratios);
  if (ratio === null) next.delete(id);
  else next.set(id, ratio);
  return next;
}
