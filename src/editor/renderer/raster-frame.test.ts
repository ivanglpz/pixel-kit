import { describe, expect, it } from "vitest";
import { planRasterFrame } from "@/editor/renderer/raster-frame";

const BOUNDS = { left: 100, top: 50, right: 300, bottom: 150 };

describe("planRasterFrame", () => {
  it("keeps the export size of the content", () => {
    const frame = planRasterFrame(BOUNDS, {
      margin: 0,
      size: { kind: "content", pixelRatio: 2, maxSide: null },
    });

    expect(frame).toEqual({
      width: 400,
      height: 200,
      matrix: [2, 0, 0, 2, -200, -100],
      background: null,
    });
  });

  it("exports a zero-height line as a one pixel tall image", () => {
    const frame = planRasterFrame(
      { left: 0, top: 10, right: 100, bottom: 10 },
      { margin: 0, size: { kind: "content", pixelRatio: 3, maxSide: null } },
    );

    expect(frame.width).toBe(300);
    expect(frame.height).toBe(1);
  });
});

describe("planRasterFrame fit size", () => {
  it("fills the fit size with the background and centers wide content", () => {
    const frame = planRasterFrame(BOUNDS, {
      margin: 0,
      size: {
        kind: "fit",
        width: 640,
        height: 400,
        maxZoom: 10,
        background: "#123456",
      },
    });

    expect(frame.width).toBe(640);
    expect(frame.height).toBe(400);
    expect(frame.background).toBe("#123456");
    expect(frame.matrix).toEqual([3.2, 0, 0, 3.2, -320, -120]);
  });

  it("centers tall content horizontally and counts the margin", () => {
    const frame = planRasterFrame(
      { left: 0, top: 0, right: 80, bottom: 180 },
      {
        margin: 10,
        size: {
          kind: "fit",
          width: 640,
          height: 400,
          maxZoom: 10,
          background: "#ffffff",
        },
      },
    );

    expect(frame.matrix).toEqual([2, 0, 0, 2, 240, 20]);
  });
});

describe("planRasterFrame max zoom", () => {
  it("does not zoom tiny content past the max zoom", () => {
    const frame = planRasterFrame(
      { left: 0, top: 0, right: 10, bottom: 10 },
      {
        margin: 0,
        size: {
          kind: "fit",
          width: 640,
          height: 400,
          maxZoom: 2,
          background: "#ffffff",
        },
      },
    );

    expect(frame.matrix).toEqual([2, 0, 0, 2, 310, 190]);
  });
});
