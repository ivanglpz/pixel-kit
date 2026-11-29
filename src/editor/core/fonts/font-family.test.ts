import { describe, expect, it } from "vitest";
import {
  fontFamilyStack,
  quoteFontFamily,
} from "@/editor/core/fonts/font-family";

describe("quoteFontFamily", () => {
  it("wraps a family name in double quotes", () => {
    expect(quoteFontFamily("Open Sans")).toBe('"Open Sans"');
  });

  it("escapes quotes and backslashes inside the name", () => {
    expect(quoteFontFamily('My "Font"\\')).toBe('"My \\"Font\\"\\\\"');
  });
});

describe("fontFamilyStack", () => {
  it("adds the sans-serif fallback after the quoted family", () => {
    expect(fontFamilyStack("Inter")).toBe('"Inter", sans-serif');
  });
});
