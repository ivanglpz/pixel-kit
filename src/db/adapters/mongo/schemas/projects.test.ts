import { describe, expect, it } from "vitest";
import { PROJECT_SLUG_INDEX_NAME, Project } from "./projects";

describe("projects schema", () => {
  it("defaults the cover page to automatic", () => {
    expect(Project.schema.path("coverPageId").options.default).toBeNull();
  });

  it("allows a missing slug and makes present ones unique per organization", () => {
    expect(Project.schema.path("slug").options.default).toBeNull();
    const index = Project.schema
      .indexes()
      .find(([, options]) => options?.name === PROJECT_SLUG_INDEX_NAME);
    expect(index?.[0]).toEqual({ organization: 1, slug: 1 });
    expect(index?.[1]).toMatchObject({
      unique: true,
      partialFilterExpression: { slug: { $type: "string" } },
    });
  });
});
