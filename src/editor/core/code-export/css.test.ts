import { describe, expect, it } from "vitest";
import { declarationsToCss } from "./css";

describe("declarationsToCss", () => {
  it("joins declarations without a trailing semicolon", () => {
    expect(
      declarationsToCss([
        ["width", "10px"],
        ["height", "0"],
      ]),
    ).toBe("width:10px;height:0");
  });

  it("returns an empty string when there is nothing to write", () => {
    expect(declarationsToCss([])).toBe("");
  });
});
