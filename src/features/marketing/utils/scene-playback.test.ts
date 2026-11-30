import { describe, expect, it } from "vitest";
import {
  MAX_PLAYING_SCENES,
  nextPlaybackTick,
  PLAYBACK_STEP,
  playingScenes,
  withRatio,
} from "./scene-playback";

describe("playingScenes", () => {
  it("plays only the most visible scenes above the threshold", () => {
    const ratios = new Map([
      ["a", 0.7],
      ["b", 1],
      ["c", 0.9],
      ["d", 0.3],
    ]);
    expect(playingScenes(ratios)).toEqual(["b", "c"]);
    expect(playingScenes(ratios)).toHaveLength(MAX_PLAYING_SCENES);
  });

  it("pauses every scene that is barely visible", () => {
    expect(playingScenes(new Map([["a", 0.2]]))).toEqual([]);
  });

  it("forgets a scene once it unmounts", () => {
    const ratios = withRatio(new Map([["a", 1]]), "a", null);
    expect(playingScenes(ratios)).toEqual([]);
  });
});

describe("nextPlaybackTick", () => {
  it("advances by whole steps, lands on the last tick and loops", () => {
    expect(nextPlaybackTick(0, 10)).toBe(PLAYBACK_STEP);
    expect(nextPlaybackTick(8, 10)).toBe(10);
    expect(nextPlaybackTick(10, 10)).toBe(0);
  });
});
