import { describe, expect, it } from "vitest";
import { tint } from "./hero-color";

describe("tint", () => {
  it("mixes a color with transparent by the given percent", () => {
    expect(tint("#112233", 20)).toBe(
      "color-mix(in srgb, #112233 20%, transparent)",
    );
  });

  it("keeps the percent inside 0 and 100", () => {
    expect(tint("#112233", 150)).toContain(" 100%");
    expect(tint("#112233", -5)).toContain(" 0%");
  });
});
