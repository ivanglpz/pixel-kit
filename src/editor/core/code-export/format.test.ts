import { describe, expect, it } from "vitest";
import { cssFamily, num, px, safeColor, safeComponentName } from "./format";

describe("number formatting", () => {
  it("rounds to two decimals and writes zero without a unit", () => {
    expect(num(1.23456)).toBe("1.23");
    expect(px(12)).toBe("12px");
    expect(px(0)).toBe("0");
    expect(px(0.001)).toBe("0");
    expect(px(-0.4)).toBe("-0.4px");
  });
});

describe("safeColor", () => {
  it("keeps hex, named and functional colors", () => {
    expect(safeColor("#aabbcc")).toBe("#aabbcc");
    expect(safeColor("red")).toBe("red");
    expect(safeColor("rgba(0, 0, 0, 0.5)")).toBe("rgba(0, 0, 0, 0.5)");
  });

  it("drops empty, transparent and anything that could carry css", () => {
    expect(safeColor(null)).toBeNull();
    expect(safeColor("")).toBeNull();
    expect(safeColor("transparent")).toBeNull();
    expect(safeColor("red;background:url(x)")).toBeNull();
    expect(safeColor("url(https://example.com/x.png)")).toBeNull();
  });
});

describe("cssFamily", () => {
  it("quotes the family and removes characters that can break out of it", () => {
    expect(cssFamily("Inter")).toBe("'Inter', sans-serif");
    expect(cssFamily("Evil';}</style>")).toBe("'Evilstyle', sans-serif");
  });
});

describe("safeComponentName", () => {
  it("accepts PascalCase identifiers and falls back to Design", () => {
    expect(safeComponentName("HeroCard")).toBe("HeroCard");
    expect(safeComponentName("hero")).toBe("Design");
    expect(safeComponentName("Hero Card")).toBe("Design");
    expect(safeComponentName("A();alert(1)")).toBe("Design");
  });
});
