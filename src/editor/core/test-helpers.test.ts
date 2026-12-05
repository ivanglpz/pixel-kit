import { describe, expect, it } from "vitest";
import { expectDefined, expectPresent } from "./test-helpers";

describe("expectDefined", () => {
  it("returns a defined value and throws on undefined", () => {
    expect(expectDefined(1, "one")).toBe(1);
    expect(() => expectDefined(undefined, "one")).toThrow(
      "expected one to be defined",
    );
  });
});

describe("expectPresent", () => {
  it("returns a present value and throws on null", () => {
    expect(expectPresent("a", "letter")).toBe("a");
    expect(() => expectPresent(null, "letter")).toThrow(
      "expected letter to be present",
    );
  });
});
