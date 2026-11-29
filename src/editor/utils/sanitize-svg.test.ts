import { describe, expect, it } from "vitest";
import {
  DEFAULT_SVG_SIZE,
  forbiddenElements,
  isForbiddenAttribute,
  isForbiddenTag,
  resolveSvgSize,
} from "@/editor/utils/sanitize-svg";

describe("isForbiddenTag", () => {
  it("forbids script and foreignObject in any case", () => {
    expect(isForbiddenTag("script")).toBe(true);
    expect(isForbiddenTag("foreignObject")).toBe(true);
    expect(isForbiddenTag("IFRAME")).toBe(true);
  });

  it("forbids every embedding tag", () => {
    expect(isForbiddenTag("object")).toBe(true);
    expect(isForbiddenTag("embed")).toBe(true);
    expect(isForbiddenTag("Script")).toBe(true);
  });

  it("allows drawing tags", () => {
    expect(isForbiddenTag("path")).toBe(false);
    expect(isForbiddenTag("style")).toBe(false);
    expect(isForbiddenTag("scripts")).toBe(false);
    expect(isForbiddenTag("svg")).toBe(false);
  });
});

describe("forbiddenElements", () => {
  it("picks script, foreignObject and embeds by local name", () => {
    const elements = [
      { localName: "path" },
      { localName: "script" },
      { localName: "g" },
      { localName: "foreignObject" },
      { localName: "iframe" },
      { localName: "object" },
      { localName: "embed" },
    ];
    expect(forbiddenElements(elements).map((el) => el.localName)).toEqual([
      "script",
      "foreignObject",
      "iframe",
      "object",
      "embed",
    ]);
  });

  it("keeps a clean icon untouched", () => {
    expect(
      forbiddenElements([{ localName: "path" }, { localName: "circle" }]),
    ).toEqual([]);
  });
});

describe("isForbiddenAttribute", () => {
  it("forbids event handlers", () => {
    expect(isForbiddenAttribute("onload", "alert(1)")).toBe(true);
    expect(isForbiddenAttribute("onClick", "x")).toBe(true);
  });

  it("forbids external and javascript links", () => {
    expect(isForbiddenAttribute("href", "https://example.com/a.svg")).toBe(
      true,
    );
    expect(isForbiddenAttribute("xlink:href", "javascript:alert(1)")).toBe(
      true,
    );
  });

  it("allows local references and inline images", () => {
    expect(isForbiddenAttribute("href", "#a")).toBe(false);
    expect(isForbiddenAttribute("xlink:href", "data:image/png;base64,AA")).toBe(
      false,
    );
    expect(isForbiddenAttribute("fill", "currentColor")).toBe(false);
  });
});

describe("resolveSvgSize", () => {
  it.each(["1em", "100%"])("takes the viewBox size for %s", (value) => {
    expect(
      resolveSvgSize({ width: value, height: value, viewBox: "0 0 48 24" }),
    ).toEqual({ width: 48, height: 24 });
  });

  it("takes the viewBox size when width and height are missing", () => {
    expect(
      resolveSvgSize({ width: null, height: null, viewBox: "0 0 16 32" }),
    ).toEqual({ width: 16, height: 32 });
  });

  it("respects plain numbers and px", () => {
    expect(
      resolveSvgSize({ width: "24", height: "24px", viewBox: "0 0 48 48" }),
    ).toEqual({ width: 24, height: 24 });
  });

  it("keeps the aspect ratio when only one side is valid", () => {
    expect(
      resolveSvgSize({ width: "24", height: "1em", viewBox: "0 0 48 24" }),
    ).toEqual({ width: 24, height: 12 });
  });

  it("falls back to the default size without valid data", () => {
    expect(
      resolveSvgSize({ width: "auto", height: null, viewBox: null }),
    ).toEqual({ width: DEFAULT_SVG_SIZE, height: DEFAULT_SVG_SIZE });
  });
});
