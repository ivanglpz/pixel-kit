import { describe, expect, it } from "vitest";
import { declarationsToCss } from "./css";
import { declarationsToTailwind } from "./tailwind";

describe("declarationsToTailwind", () => {
  it("maps keywords to utilities and values to arbitrary classes", () => {
    expect(
      declarationsToTailwind([
        ["position", "absolute"],
        ["left", "10px"],
        ["width", "200px"],
        ["background-color", "#112233"],
        ["text-align", "center"],
      ]),
    ).toBe("absolute left-[10px] w-[200px] bg-[#112233] text-center");
  });

  it("writes rotate, color and unknown properties as arbitrary values", () => {
    expect(
      declarationsToTailwind([
        ["transform", "rotate(45deg)"],
        ["color", "#fff"],
        ["font-family", "'Inter', sans-serif"],
        ["box-shadow", "0 2px 4px rgba(0,0,0,0.5)"],
      ]),
    ).toBe(
      "rotate-[45deg] text-[color:#fff] [font-family:'Inter',_sans-serif] shadow-[0_2px_4px_rgba(0,0,0,0.5)]",
    );
  });

  it("escapes underscores so they are not read as spaces", () => {
    expect(declarationsToTailwind([["content", "a_b c"]])).toBe(
      "[content:a\\_b_c]",
    );
  });
});

describe("declarationsToCss", () => {
  it("joins declarations without a trailing semicolon", () => {
    expect(
      declarationsToCss([
        ["width", "10px"],
        ["height", "0"],
      ]),
    ).toBe("width:10px;height:0");
  });
});
