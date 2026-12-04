import { describe, expect, it } from "vitest";
import { typingStart, typingView } from "./useTypedText";

describe("useTypedText", () => {
  it("waits for the start delay before showing characters", () => {
    expect(typingStart(380)).toBe(-10);
    expect(typingView("hello", typingStart(380), true)).toEqual({
      typed: "",
      rest: "hello",
      isTyping: false,
    });
  });

  it("types progressively and stops at the end", () => {
    expect(typingView("hello", 2, true)).toEqual({
      typed: "he",
      rest: "llo",
      isTyping: true,
    });
    expect(typingView("hello", 5, true).isTyping).toBe(false);
  });

  it("shows the whole text when not animated", () => {
    expect(typingView("hello", -10, false)).toEqual({
      typed: "hello",
      rest: "",
      isTyping: false,
    });
  });
});
