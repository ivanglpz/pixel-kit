import { describe, expect, it } from "vitest";
import { Project } from "./projects";

describe("projects schema", () => {
  it("defaults the cover page to automatic", () => {
    expect(Project.schema.path("coverPageId").options.default).toBeNull();
  });
});
