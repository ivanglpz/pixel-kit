import { describe, expect, it } from "vitest";
import { EMPTY_OVERLAY, type OverlayBox } from "./overlay-scene";

describe("EMPTY_OVERLAY", () => {
  it("draws nothing", () => {
    expect(EMPTY_OVERLAY.boxes).toEqual([]);
    expect(EMPTY_OVERLAY.transformer).toBeNull();
    expect(EMPTY_OVERLAY.marquee).toBeNull();
  });

  it("accepts the agent box style", () => {
    const box: OverlayBox = {
      style: "agent",
      world: [1, 0, 0, 1, 0, 0],
      width: 10,
      height: 10,
    };
    expect(box.style).toBe("agent");
  });
});
