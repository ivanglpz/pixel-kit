import { describe, expect, it } from "vitest";
import {
  ensureVisible,
  hslaToHsva,
  hsvaToHex,
  hsvaToHsla,
  hsvaToRgba,
  parseColor,
  rgbaToHsva,
  toHex,
} from "./color-model";

describe("parseColor", () => {
  it("reads short, long and alpha hex with or without hash", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("336699")).toEqual({ r: 51, g: 102, b: 153, a: 1 });
    expect(parseColor("#33669980")?.a).toBeCloseTo(128 / 255);
    expect(parseColor("#f008")?.a).toBeCloseTo(136 / 255);
  });

  it("reads transparent as an invisible white", () => {
    expect(parseColor("transparent")).toEqual({ r: 255, g: 255, b: 255, a: 0 });
  });

  it("rejects anything else", () => {
    expect(parseColor("#12")).toBeNull();
    expect(parseColor("rgb(1,2,3)")).toBeNull();
    expect(parseColor("#gggggg")).toBeNull();
  });
});

describe("toHex", () => {
  it("omits alpha when opaque", () => {
    expect(toHex({ r: 51, g: 102, b: 153, a: 1 })).toBe("#336699");
  });

  it("appends the alpha byte when translucent", () => {
    expect(toHex({ r: 255, g: 0, b: 0, a: 0.5 })).toBe("#ff000080");
    expect(toHex({ r: 255, g: 0, b: 0, a: 0 })).toBe("#ff000000");
  });

  it("clamps channels", () => {
    expect(toHex({ r: 300, g: -4, b: 0, a: 2 })).toBe("#ff0000");
  });
});

describe("hsv conversion", () => {
  it("maps the primaries", () => {
    expect(hsvaToHex({ h: 0, s: 100, v: 100, a: 1 })).toBe("#ff0000");
    expect(hsvaToHex({ h: 120, s: 100, v: 100, a: 1 })).toBe("#00ff00");
    expect(hsvaToHex({ h: 240, s: 100, v: 100, a: 1 })).toBe("#0000ff");
    expect(hsvaToHex({ h: 0, s: 0, v: 100, a: 1 })).toBe("#ffffff");
    expect(hsvaToHex({ h: 200, s: 50, v: 0, a: 1 })).toBe("#000000");
  });

  it("round-trips through rgb", () => {
    const rgba = { r: 51, g: 102, b: 153, a: 1 };
    expect(hsvaToRgba(rgbaToHsva(rgba, 0))).toEqual(rgba);
  });

  it("keeps the fallback hue for greys", () => {
    expect(rgbaToHsva({ r: 128, g: 128, b: 128, a: 1 }, 210).h).toBe(210);
  });

  it("wraps negative and large hues", () => {
    expect(hsvaToHex({ h: -120, s: 100, v: 100, a: 1 })).toBe("#0000ff");
    expect(hsvaToHex({ h: 480, s: 100, v: 100, a: 1 })).toBe("#00ff00");
  });
});

describe("hsl conversion", () => {
  it("maps known colors", () => {
    expect(hsvaToHsla({ h: 0, s: 100, v: 100, a: 1 })).toEqual({
      h: 0,
      s: 100,
      l: 50,
      a: 1,
    });
    expect(hsvaToHsla({ h: 10, s: 0, v: 100, a: 1 }).l).toBe(100);
    expect(hsvaToHsla({ h: 10, s: 40, v: 0, a: 1 }).s).toBe(0);
  });

  it("round-trips through hsva", () => {
    const hsva = { h: 210, s: 60, v: 80, a: 0.5 };
    const back = hslaToHsva(hsvaToHsla(hsva));
    expect(back.h).toBeCloseTo(hsva.h);
    expect(back.s).toBeCloseTo(hsva.s);
    expect(back.v).toBeCloseTo(hsva.v);
    expect(back.a).toBe(0.5);
  });
});

describe("ensureVisible", () => {
  it("raises a fully transparent color to opaque and leaves others alone", () => {
    expect(ensureVisible({ h: 10, s: 20, v: 30, a: 0 }).a).toBe(1);
    expect(ensureVisible({ h: 10, s: 20, v: 30, a: 0.4 }).a).toBe(0.4);
  });
});
