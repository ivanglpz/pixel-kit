import { describe, expect, it } from "vitest";
import type { Viewport } from "./types";
import {
  MAX_SCALE,
  pinchViewport,
  screenToWorld,
  type PointPair,
} from "./viewport";

const VIEWPORT: Viewport = {
  scale: { x: 2, y: 2 },
  position: { x: 40, y: -20 },
};

describe("pinchViewport", () => {
  it("pans by the midpoint shift when the fingers keep their distance", () => {
    const from: PointPair = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    const to: PointPair = [
      { x: 130, y: 80 },
      { x: 230, y: 80 },
    ];

    expect(pinchViewport(VIEWPORT, from, to)).toEqual({
      scale: { x: 2, y: 2 },
      position: { x: 70, y: -40 },
    });
  });

  it("zooms by the distance ratio and keeps the pinched world point under the fingers", () => {
    const from: PointPair = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    const to: PointPair = [
      { x: 60, y: 120 },
      { x: 260, y: 120 },
    ];

    const next = pinchViewport(VIEWPORT, from, to);

    expect(next.scale).toEqual({ x: 4, y: 4 });
    expect(screenToWorld(next, { x: 160, y: 120 })).toEqual(
      screenToWorld(VIEWPORT, { x: 150, y: 100 }),
    );
  });
});

describe("pinchViewport", () => {
  it("does not zoom when both fingers start on the same point", () => {
    const from: PointPair = [
      { x: 100, y: 100 },
      { x: 100, y: 100 },
    ];
    const to: PointPair = [
      { x: 90, y: 100 },
      { x: 110, y: 100 },
    ];

    const next = pinchViewport(VIEWPORT, from, to);

    expect(next.scale).toEqual({ x: 2, y: 2 });
    expect(Number.isFinite(next.position.x)).toBe(true);
  });

  it("clamps the zoom to the maximum scale", () => {
    const from: PointPair = [
      { x: 100, y: 100 },
      { x: 101, y: 100 },
    ];
    const to: PointPair = [
      { x: 0, y: 100 },
      { x: 1000, y: 100 },
    ];

    expect(pinchViewport(VIEWPORT, from, to).scale.x).toBe(MAX_SCALE);
  });
});
