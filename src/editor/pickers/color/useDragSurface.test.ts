import { describe, expect, it } from "vitest";
import { pointFromRect } from "./useDragSurface";

const RECT = { left: 100, top: 50, width: 200, height: 100 };

describe("pointFromRect", () => {
  it("maps a position inside the surface to 0..1", () => {
    expect(pointFromRect(200, 100, RECT)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("clamps positions outside the surface", () => {
    expect(pointFromRect(-40, 900, RECT)).toEqual({ x: 0, y: 1 });
    expect(pointFromRect(900, -40, RECT)).toEqual({ x: 1, y: 0 });
  });

  it("returns zero for an empty surface", () => {
    expect(
      pointFromRect(10, 10, { left: 0, top: 0, width: 0, height: 0 }),
    ).toEqual({
      x: 0,
      y: 0,
    });
  });
});
