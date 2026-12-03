import { describe, expect, it } from "vitest";
import { searchFonts } from "@/editor/core/fonts/search-fonts";

const LIMIT = 100;

describe("searchFonts", () => {
  it("puts Press Start 2P first for press", () => {
    const [first] = searchFonts({
      query: "press",
      category: null,
      limit: LIMIT,
    });
    expect(first?.family).toBe("Press Start 2P");
  });

  it("returns the rounded category for round", () => {
    const families = searchFonts({
      query: "round",
      category: null,
      limit: LIMIT,
    }).map((entry) => entry.family);
    expect(families).toEqual(
      expect.arrayContaining([
        "Fredoka",
        "Nunito",
        "M PLUS Rounded 1c",
        "Baloo 2",
      ]),
    );
  });

  it("lists only mono families in alphabetical order without a query", () => {
    const results = searchFonts({
      query: null,
      category: "mono",
      limit: LIMIT,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((entry) => entry.category === "mono")).toBe(true);
    const families = results.map((entry) => entry.family);
    expect(families).toEqual(families.toSorted((a, b) => a.localeCompare(b)));
  });
});

describe("searchFonts", () => {
  it("cuts the results at the limit", () => {
    expect(searchFonts({ query: null, category: null, limit: 3 })).toHaveLength(
      3,
    );
  });

  it("returns an empty list when nothing matches", () => {
    expect(
      searchFonts({ query: "zzzz-no-font", category: null, limit: LIMIT }),
    ).toEqual([]);
  });
});
