import { describe, expect, it } from "vitest";
import {
  ORGANIZATION_SECTIONS,
  resolveOrganizationSection,
} from "./organization-nav";

describe("resolveOrganizationSection", () => {
  it("maps each organization page to its section", () => {
    expect(resolveOrganizationSection("/app/[orgId]")).toBe("projects");
    expect(resolveOrganizationSection("/app/[orgId]/projects/new")).toBe(
      "projects",
    );
    expect(resolveOrganizationSection("/app/[orgId]/settings/members")).toBe(
      "members",
    );
    expect(resolveOrganizationSection("/app/[orgId]/assets")).toBe("assets");
    expect(resolveOrganizationSection("/app/[orgId]/settings/general")).toBe(
      "settings",
    );
  });

  it("returns null outside the organization pages", () => {
    expect(resolveOrganizationSection("/app")).toBeNull();
    expect(resolveOrganizationSection("/app/[orgId]/unknown")).toBeNull();
  });

  it("lists the sections in navigation order", () => {
    expect(ORGANIZATION_SECTIONS).toEqual([
      "projects",
      "members",
      "assets",
      "settings",
    ]);
  });
});
