import { describe, expect, it } from "vitest";
import { toToon } from "./encode";

describe("toToon", () => {
  it("encodes plain values", () => {
    expect(toToon({ rev: 3 })).toBe("rev: 3");
  });

  it("removes hidden characters from user text before encoding", () => {
    const text = toToon({ name: "Pay\u200bment\u{e0049}\u202e" });

    expect(text).toBe("name: Payment");
  });

  it("caps very long user text", () => {
    const text = toToon({ name: "a".repeat(20_000) });

    expect(text.length).toBeLessThan(10_100);
    expect(text.endsWith("…")).toBe(true);
  });
});
