import { describe, expect, it } from "vitest";
import { resolveScale } from "./useFitScale";

describe("resolveScale", () => {
  it("stays unresolved until the canvas has been measured", () => {
    expect(resolveScale(null, { w: 600, h: 400 })).toBeNull();
  });

  it("fits the design once the canvas has a size", () => {
    expect(resolveScale({ w: 600, h: 1000 }, { w: 600, h: 400 })).toBeCloseTo(
      0.88,
    );
  });

  it("stays unresolved while the canvas has no area", () => {
    expect(resolveScale({ w: 0, h: 500 }, { w: 600, h: 400 })).toBeNull();
    expect(resolveScale({ w: 500, h: 0 }, { w: 600, h: 400 })).toBeNull();
  });
});
