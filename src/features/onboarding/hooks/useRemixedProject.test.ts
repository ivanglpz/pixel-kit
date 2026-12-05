import { describe, expect, it } from "vitest";
import { findRemixedProject } from "./useRemixedProject";

const PROJECTS = [
  { _id: "p1", name: "Landing" },
  { _id: "p2", name: "Pricing" },
];

describe("findRemixedProject", () => {
  it("finds the copy the visitor just made", () => {
    expect(findRemixedProject(PROJECTS, "p2")).toEqual({
      id: "p2",
      name: "Pricing",
    });
  });

  it("returns nothing when the copy is not listed yet", () => {
    expect(findRemixedProject(PROJECTS, "p3")).toBeNull();
    expect(findRemixedProject(undefined, "p1")).toBeNull();
  });

  it("returns nothing when the page was not opened from a remix", () => {
    expect(findRemixedProject(PROJECTS, null)).toBeNull();
  });
});
