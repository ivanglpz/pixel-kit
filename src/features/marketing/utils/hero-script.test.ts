import { describe, expect, it } from "vitest";
import {
  HERO_DESIGNS,
  HERO_INITIAL_BEAT,
  HERO_TARGETS,
  beatTarget,
  heroDesign,
  nextBeat,
  nextDesignIndex,
  selectedLayer,
  typedSlice,
} from "./hero-script";

describe("hero-script", () => {
  it("walks every target of a design and then moves to the next design", () => {
    const beats = Array.from({ length: HERO_TARGETS.length + 1 }).reduce<
      readonly (typeof HERO_INITIAL_BEAT)[]
    >(
      (acc) => [...acc, nextBeat(acc[acc.length - 1] ?? HERO_INITIAL_BEAT)],
      [HERO_INITIAL_BEAT],
    );

    expect(beats.slice(0, HERO_TARGETS.length).map(beatTarget)).toEqual(
      HERO_TARGETS,
    );
    expect(beats[HERO_TARGETS.length]).toEqual({ design: 1, step: 0 });
  });

  it("wraps from the last design back to the first", () => {
    const last = {
      design: HERO_DESIGNS.length - 1,
      step: HERO_TARGETS.length - 1,
    };

    expect(nextBeat(last)).toEqual({ design: 0, step: 0 });
    expect(nextDesignIndex(last)).toBe(0);
  });

  it("keeps the cover selected while the cursor goes to the next tab", () => {
    expect(selectedLayer({ design: 0, step: HERO_TARGETS.length - 1 })).toBe(
      "cover",
    );
    expect(selectedLayer({ design: 0, step: 0 })).toBe("headline");
  });

  it("resolves any index to a design", () => {
    expect(heroDesign(1).id).toBe("mobile");
    expect(heroDesign(HERO_DESIGNS.length).id).toBe("coffee");
  });

  it("slices typed text without leaving its bounds", () => {
    expect(typedSlice("abc", 2)).toEqual(["ab", "c"]);
    expect(typedSlice("abc", 99)).toEqual(["abc", ""]);
    expect(typedSlice("abc", -3)).toEqual(["", "abc"]);
  });
});
