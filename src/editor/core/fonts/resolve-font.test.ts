import { describe, expect, it } from "vitest";
import {
  cssFontWeight,
  resolveFontFace,
} from "@/editor/core/fonts/resolve-font";

describe("resolveFontFace", () => {
  it("resolves Roboto bold to its 700 file", () => {
    const face = resolveFontFace("Roboto", "bold");
    expect(face).toMatchObject({
      kind: "catalog",
      family: "Roboto",
      weight: 700,
      url: "/fonts/roboto/roboto-700.ttf",
    });
  });

  it("resolves Arial to the Arimo files registered as Arial", () => {
    const face = resolveFontFace("Arial", "normal");
    expect(face).toMatchObject({
      kind: "catalog",
      family: "Arial",
      weight: 400,
      url: "/fonts/arimo/arimo-400.ttf",
    });
    expect(face.kind === "catalog" && face.entry.id).toBe("arimo");
  });

  it("keeps the original name of an unknown family for the fallback", () => {
    expect(resolveFontFace("Comic Sans MS", "400")).toEqual({
      kind: "unknown",
      family: "Comic Sans MS",
    });
  });
});

describe("cssFontWeight", () => {
  it("uses the resolved weight for a catalog family", () => {
    expect(cssFontWeight("Fredoka", "900")).toBe(700);
    expect(cssFontWeight("Press Start 2P", "bold")).toBe(400);
  });

  it("uses the canonical weight for a family outside the catalog", () => {
    expect(cssFontWeight("Comic Sans MS", "bold")).toBe(700);
    expect(cssFontWeight("Comic Sans MS", "300")).toBe(300);
  });
});
