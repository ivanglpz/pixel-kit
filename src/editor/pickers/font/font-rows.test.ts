import { describe, expect, it } from "vitest";
import type { FontCatalogEntry } from "@/editor/core/fonts/types";
import { buildFontRows, moveFontFocus } from "./font-rows";

function entry(family: string): FontCatalogEntry {
  return {
    id: family.toLowerCase(),
    family,
    category: "sans",
    weights: [400],
    license: "OFL-1.1",
    version: "5.3.0",
  };
}

const RESULTS = [entry("Fredoka"), entry("Inter"), entry("Nunito")];

function labels(rows: ReturnType<typeof buildFontRows>): readonly string[] {
  return rows.map((row) =>
    row.kind === "header" ? `# ${row.section}` : row.family,
  );
}

describe("buildFontRows", () => {
  it("lists the results flat while filtering", () => {
    const rows = buildFontRows({
      results: RESULTS,
      recentFamilies: ["Inter"],
      unknownFamily: "Comic Sans MS",
      isFiltered: true,
    });
    expect(labels(rows)).toEqual(["Fredoka", "Inter", "Nunito"]);
  });

  it("puts the unknown family and the recent ones before all fonts", () => {
    const rows = buildFontRows({
      results: RESULTS,
      recentFamilies: ["Nunito", "Gone"],
      unknownFamily: "Comic Sans MS",
      isFiltered: false,
    });
    expect(labels(rows)).toEqual([
      "# current",
      "Comic Sans MS",
      "# recent",
      "Nunito",
      "# all",
      "Fredoka",
      "Inter",
      "Nunito",
    ]);
  });

  it("skips the headers when there is only one section", () => {
    const rows = buildFontRows({
      results: RESULTS,
      recentFamilies: [],
      unknownFamily: null,
      isFiltered: false,
    });
    expect(labels(rows)).toEqual(["Fredoka", "Inter", "Nunito"]);
  });
});

describe("moveFontFocus", () => {
  const rows = buildFontRows({
    results: RESULTS,
    recentFamilies: ["Nunito"],
    unknownFamily: null,
    isFiltered: false,
  });

  it("skips section headers", () => {
    expect(moveFontFocus(rows, 1, "ArrowDown", 5)).toEqual({
      kind: "index",
      index: 3,
    });
  });

  it("leaves the list from the first row", () => {
    expect(moveFontFocus(rows, 1, "ArrowUp", 5)).toEqual({ kind: "exit-top" });
  });

  it("jumps to the last row with End", () => {
    expect(moveFontFocus(rows, 1, "End", 5)).toEqual({
      kind: "index",
      index: 5,
    });
  });
});
