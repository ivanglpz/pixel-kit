import { describe, expect, it } from "vitest";
import { isEyeDropperLike } from "./useEyeDropper";

describe("isEyeDropperLike", () => {
  it("accepts an object with an open method", () => {
    expect(isEyeDropperLike({ open: async () => ({ sRGBHex: "#fff" }) })).toBe(
      true,
    );
  });

  it("rejects everything else", () => {
    expect(isEyeDropperLike(null)).toBe(false);
    expect(isEyeDropperLike("open")).toBe(false);
    expect(isEyeDropperLike({ open: 1 })).toBe(false);
  });
});
