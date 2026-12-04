import { describe, expect, it } from "vitest";
import { parseTutorialSteps } from "./tutorial-steps";

describe("parseTutorialSteps", () => {
  it("keeps the steps in order, whatever their count", () => {
    const raw = {
      one: { title: "A", body: "a" },
      two: { title: "B", body: "b" },
      three: { title: "C", body: "c" },
    };
    expect(parseTutorialSteps(raw).map((step) => step.title)).toEqual([
      "A",
      "B",
      "C",
    ]);
  });

  it("drops entries that are not a title and body pair", () => {
    expect(parseTutorialSteps({ one: { title: "A" }, two: "x" })).toEqual([]);
  });

  it("returns no steps for a missing or non-object value", () => {
    expect(parseTutorialSteps(undefined)).toEqual([]);
    expect(parseTutorialSteps("steps")).toEqual([]);
  });
});
