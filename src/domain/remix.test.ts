import { describe, expect, it } from "vitest";
import type { OrganizationSummary } from "./organizations";
import { pickRemixOrganization } from "./remix";

describe("pickRemixOrganization", () => {
  const owned: OrganizationSummary = { _id: "a", name: "Mine", role: "owner" };
  const viewer: OrganizationSummary = {
    _id: "b",
    name: "Read only",
    role: "viewer",
  };
  const editor: OrganizationSummary = {
    _id: "c",
    name: "Team",
    role: "editor",
  };

  it("prefers the last organization when the user can create projects there", () => {
    expect(pickRemixOrganization([owned, editor], "c")).toBe(editor);
  });

  it("skips a last organization where the user only views", () => {
    expect(pickRemixOrganization([viewer, owned], "b")).toBe(owned);
  });

  it("returns null when no organization accepts new projects", () => {
    expect(pickRemixOrganization([viewer], null)).toBeNull();
    expect(pickRemixOrganization([], null)).toBeNull();
  });
});
