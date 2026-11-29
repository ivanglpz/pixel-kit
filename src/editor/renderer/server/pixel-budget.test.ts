import { describe, expect, it } from "vitest";
import { pickWithinPixelBudget, type PixelBudgetPick } from "./pixel-budget";

interface Entry {
  readonly key: string;
  readonly pixels: number;
}

function entry(key: string, pixels: number): Entry {
  return { key, pixels };
}

function kindsOf(
  picks: readonly PixelBudgetPick<Entry>[],
): readonly (readonly string[])[] {
  return picks.map((pick) => [pick.entry.key, pick.kind]);
}

describe("pickWithinPixelBudget", () => {
  it("decodes every image while the total fits the budget", () => {
    const picks = pickWithinPixelBudget([entry("a", 40), entry("b", 60)], 100);
    expect(kindsOf(picks)).toEqual([
      ["a", "decode"],
      ["b", "decode"],
    ]);
  });

  it("marks images past the budget as over budget, in order", () => {
    const picks = pickWithinPixelBudget(
      [entry("a", 60), entry("b", 60), entry("c", 30), entry("d", 20)],
      100,
    );
    expect(kindsOf(picks)).toEqual([
      ["a", "decode"],
      ["b", "over-budget"],
      ["c", "decode"],
      ["d", "over-budget"],
    ]);
  });

  it("never decodes a single image larger than the budget", () => {
    const picks = pickWithinPixelBudget([entry("huge", 101)], 100);
    expect(kindsOf(picks)).toEqual([["huge", "over-budget"]]);
  });

  it("returns nothing for no images", () => {
    expect(pickWithinPixelBudget([], 100)).toEqual([]);
  });
});
