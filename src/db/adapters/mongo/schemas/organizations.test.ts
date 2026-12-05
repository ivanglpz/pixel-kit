import { describe, expect, it } from "vitest";
import { Organization } from "./organizations";

describe("organizations schema", () => {
  it("starts with no slug changes used", () => {
    expect(Organization.schema.path("slugChangeCount").options.default).toBe(0);
  });

  it("keeps the last slug change optional for old organizations", () => {
    expect(Organization.schema.path("slugChangedAt").options.required).toBe(
      false,
    );
  });
});
