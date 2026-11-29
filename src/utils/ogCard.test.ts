import { describe, expect, it } from "vitest";
import { fitContain, gridDots, insetRect, truncateToWidth } from "./ogCard";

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

describe("gridDots", () => {
  it("covers the area including both edges", () => {
    const dots = gridDots({ x: 0, y: 0, width: 48, height: 24 }, 24);
    expect(dots).toHaveLength(6);
    expect(dots.at(-1)).toEqual({ x: 48, y: 24 });
  });

  it("returns nothing for a non-positive step", () => {
    expect(gridDots(BOX, 0)).toEqual([]);
  });
});
