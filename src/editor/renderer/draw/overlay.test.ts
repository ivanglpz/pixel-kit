import { describe, expect, it } from "vitest";
import { viewMatrix } from "./overlay";

describe("viewMatrix", () => {
  it("scales and translates by the device pixel ratio", () => {
    const matrix = viewMatrix(
      { scale: { x: 2, y: 3 }, position: { x: 10, y: 20 } },
      2,
    );
    expect(matrix).toEqual([4, 0, 0, 6, 20, 40]);
  });
});
