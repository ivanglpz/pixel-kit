import { describe, expect, it } from "vitest";
import { HERO_INITIAL_BEAT } from "@/features/marketing/utils/hero-script";
import { resolveBeat } from "./useHeroBeat";

describe("useHeroBeat", () => {
  it("keeps the running beat when motion is allowed", () => {
    const beat = { design: 2, step: 3 };

    expect(resolveBeat(beat, false)).toBe(beat);
  });

  it("freezes on the first design with reduced motion", () => {
    expect(resolveBeat({ design: 2, step: 3 }, true)).toBe(HERO_INITIAL_BEAT);
  });
});
