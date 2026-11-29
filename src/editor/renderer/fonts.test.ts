import { describe, expect, it } from "vitest";
import { isFontUsable } from "@/editor/renderer/fonts";

describe("isFontUsable", () => {
  it("holds back a catalog family until its face has loaded", () => {
    expect(isFontUsable("Archivo Black", 400)).toBe(false);
  });

  it("lets families outside the catalog through untouched", () => {
    expect(isFontUsable("Helvetica Neue", 400)).toBe(true);
  });
});
