import { describe, expect, it } from "vitest";
import type { IProject } from "@/domain/types";
import { canStartSample, toSampleProject } from "./useSampleProject";

describe("canStartSample", () => {
  it("starts only for a loaded, empty workspace with a target", () => {
    expect(canStartSample("org", 0)).toBe(true);
  });

  it("waits while projects are loading or no organization is picked", () => {
    expect(canStartSample("org", null)).toBe(false);
    expect(canStartSample(null, 0)).toBe(false);
  });

  it("never copies into a workspace that already has projects", () => {
    expect(canStartSample("org", 1)).toBe(false);
  });
});

describe("toSampleProject", () => {
  it("is null until the copy exists", () => {
    expect(toSampleProject(undefined)).toBeNull();
  });

  it("keeps the id and name the prompt needs", () => {
    const project = { _id: "p1", name: "Coffee" } as IProject;
    expect(toSampleProject(project)).toEqual({ id: "p1", name: "Coffee" });
  });
});
