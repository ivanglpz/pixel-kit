import { describe, expect, it } from "vitest";
import {
  canonicalFontWeight,
  FONT_WEIGHT_VALUES,
  fontFamilyPatches,
  fontWeightChoices,
  resolveFontWeight,
  toFontWeight,
  weightForFamily,
} from "@/editor/core/fonts/font-weight";

describe("resolveFontWeight", () => {
  it("falls back to the only weight Press Start 2P has", () => {
    expect(resolveFontWeight(fontWeightChoices("Press Start 2P"), 700)).toBe(
      400,
    );
  });

  it("clamps Fredoka to its lightest and boldest weights", () => {
    const fredoka = fontWeightChoices("Fredoka");
    expect(resolveFontWeight(fredoka, 200)).toBe(300);
    expect(resolveFontWeight(fredoka, 900)).toBe(700);
  });

  it("looks up to 500 before going lighter when asked for normal", () => {
    expect(resolveFontWeight([500, 700], canonicalFontWeight("normal"))).toBe(
      500,
    );
  });

  it("looks lighter first below 400", () => {
    expect(resolveFontWeight([200, 400], 300)).toBe(200);
  });

  it("looks bolder first above 500", () => {
    expect(resolveFontWeight([500, 800], 600)).toBe(800);
  });
});

describe("canonicalFontWeight", () => {
  it.each([
    ["normal", 400],
    ["bold", 700],
    ["lighter", 100],
    ["bolder", 700],
    ["600", 600],
  ] as const)("maps %s to %i", (weight, expected) => {
    expect(canonicalFontWeight(weight)).toBe(expected);
  });
});

describe("weightForFamily", () => {
  it("moves Inter 900 to Fredoka 700", () => {
    expect(weightForFamily("Fredoka", "900")).toBe("700");
  });

  it("keeps 500 when moving from Fredoka to Inter", () => {
    expect(weightForFamily("Inter", "500")).toBe("500");
  });
});

describe("fontWeightChoices", () => {
  it("offers only 400 for Press Start 2P", () => {
    expect(fontWeightChoices("Press Start 2P")).toEqual([400]);
  });

  it("offers the nine weights for an unknown family", () => {
    expect(fontWeightChoices("Comic Sans MS")).toEqual(FONT_WEIGHT_VALUES);
  });
});

describe("toFontWeight", () => {
  it("returns the numeric font weight for a valid value", () => {
    expect(toFontWeight(600)).toBe("600");
  });

  it("returns null for a value that is not a font weight", () => {
    expect(toFontWeight(450)).toBeNull();
  });
});

describe("fontFamilyPatches", () => {
  it("adjusts each weight of a mixed selection to the new family", () => {
    expect(
      fontFamilyPatches("Fredoka", [
        { id: "a", fontWeight: "900" },
        { id: "b", fontWeight: "400" },
        { id: "c", fontWeight: "800" },
      ]),
    ).toEqual([
      { fontWeight: "700", nodeIds: ["a", "c"] },
      { fontWeight: "400", nodeIds: ["b"] },
    ]);
  });

  it("returns one patch when every node lands on the same weight", () => {
    expect(
      fontFamilyPatches("Press Start 2P", [
        { id: "a", fontWeight: "700" },
        { id: "b", fontWeight: "300" },
      ]),
    ).toEqual([{ fontWeight: "400", nodeIds: ["a", "b"] }]);
  });

  it("returns no patch without nodes", () => {
    expect(fontFamilyPatches("Inter", [])).toEqual([]);
  });
});
