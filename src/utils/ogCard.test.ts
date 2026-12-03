import { describe, expect, it } from "vitest";
import {
  fitContain,
  fitCover,
  insetRect,
  siteHost,
  sizeLabel,
  truncateToWidth,
  wrapLines,
} from "./ogCard";

const BOX = { x: 10, y: 20, width: 400, height: 200 };

const measureByLength = (value: string) => Array.from(value).length * 10;

describe("fitContain", () => {
  it("fits a wide image to the box width and centers it vertically", () => {
    expect(fitContain({ width: 800, height: 200 }, BOX)).toEqual({
      x: 10,
      y: 70,
      width: 400,
      height: 100,
    });
  });

  it("fits a tall image to the box height and centers it horizontally", () => {
    expect(fitContain({ width: 100, height: 400 }, BOX)).toEqual({
      x: 185,
      y: 20,
      width: 50,
      height: 200,
    });
  });

  it("returns null for empty sources or boxes", () => {
    expect(fitContain({ width: 0, height: 10 }, BOX)).toBeNull();
    expect(
      fitContain({ width: 10, height: 10 }, { ...BOX, width: 0 }),
    ).toBeNull();
  });
});

describe("insetRect", () => {
  it("never returns a negative size", () => {
    expect(insetRect({ x: 0, y: 0, width: 10, height: 10 }, 20)).toEqual({
      x: 20,
      y: 20,
      width: 0,
      height: 0,
    });
  });
});

describe("truncateToWidth", () => {
  it("keeps text that already fits", () => {
    expect(truncateToWidth("Landing", 100, measureByLength)).toBe("Landing");
  });

  it("adds an ellipsis and stays within the width", () => {
    const result = truncateToWidth(
      "A very long project name",
      100,
      measureByLength,
    );
    expect(result.endsWith("…")).toBe(true);
    expect(measureByLength(result)).toBeLessThanOrEqual(100);
    expect(result).toBe("A very lo…");
  });

  it("returns only the ellipsis when nothing else fits", () => {
    expect(truncateToWidth("Landing", 15, measureByLength)).toBe("…");
  });
});

describe("fitCover", () => {
  it("crops the sides of a wide image to fill the box", () => {
    expect(
      fitCover({ width: 800, height: 200 }, { width: 200, height: 100 }),
    ).toEqual({ x: 0, y: 0, width: 400, height: 200 });
  });

  it("crops the bottom of a tall image to fill the box", () => {
    expect(
      fitCover({ width: 100, height: 400 }, { width: 200, height: 100 }),
    ).toEqual({ x: 0, y: 0, width: 100, height: 50 });
  });

  it("returns null for empty sources or boxes", () => {
    expect(fitCover({ width: 0, height: 10 }, BOX)).toBeNull();
    expect(
      fitCover({ width: 10, height: 10 }, { width: 0, height: 10 }),
    ).toBeNull();
  });
});

describe("wrapLines", () => {
  it("breaks text at words within the width", () => {
    expect(
      wrapLines("Analytics dashboard v2", 100, 3, measureByLength),
    ).toEqual(["Analytics", "dashboard", "v2"]);
  });

  it("ends the last allowed line with an ellipsis when text is left", () => {
    const lines = wrapLines(
      "One two three four five six seven",
      100,
      2,
      measureByLength,
    );
    expect(lines).toHaveLength(2);
    const [first, last] = lines;
    expect(first).toBe("One two");
    expect(last?.endsWith("…")).toBe(true);
    expect(last === undefined ? 0 : measureByLength(last)).toBeLessThanOrEqual(
      100,
    );
  });

  it("truncates a single word wider than the line", () => {
    expect(wrapLines("Supercalifragilistic", 100, 2, measureByLength)).toEqual([
      "Supercali…",
    ]);
  });

  it("returns no lines for blank text", () => {
    expect(wrapLines("   ", 100, 2, measureByLength)).toEqual([]);
  });
});

describe("siteHost", () => {
  it("keeps only the host of the site url", () => {
    expect(siteHost("https://pixel-kit.vercel.app")).toBe(
      "pixel-kit.vercel.app",
    );
    expect(siteHost("http://localhost:3000/")).toBe("localhost:3000");
  });
});

describe("sizeLabel", () => {
  it("rounds the size and joins it with a multiplication sign", () => {
    expect(sizeLabel({ width: 1440, height: 899.6 })).toBe("1440 × 900");
  });
});
