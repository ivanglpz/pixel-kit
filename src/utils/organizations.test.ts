import { describe, expect, it } from "vitest";
import type { OrganizationSummary } from "@/services/organizations";
import {
  ORGANIZATION_NAME_MAX_LENGTH,
  addOrganization,
  validateOrganizationName,
} from "@/utils/organizations";

function organization(id: string, name: string): OrganizationSummary {
  return { _id: id, name, role: "owner" };
}

describe("validateOrganizationName", () => {
  it("trims a valid name", () => {
    expect(validateOrganizationName("  Acme  ")).toEqual({
      kind: "valid",
      name: "Acme",
    });
  });

  it.each(["", "   "])("rejects %j as empty", (value) => {
    expect(validateOrganizationName(value)).toEqual({
      kind: "invalid",
      reason: "empty",
    });
  });

  it("accepts the maximum length and rejects one more", () => {
    const longest = "a".repeat(ORGANIZATION_NAME_MAX_LENGTH);
    expect(ORGANIZATION_NAME_MAX_LENGTH).toBe(60);
    expect(validateOrganizationName(longest)).toEqual({
      kind: "valid",
      name: longest,
    });
    expect(validateOrganizationName(`${longest}a`)).toEqual({
      kind: "invalid",
      reason: "too-long",
    });
  });

  it.each([42, null, { $gt: "" }])("rejects %j as not text", (value) => {
    expect(validateOrganizationName(value)).toEqual({
      kind: "invalid",
      reason: "not-text",
    });
  });
});

describe("addOrganization", () => {
  it("appends without mutating the list", () => {
    const list = Object.freeze([organization("a", "Acme")]);
    const next = addOrganization(list, organization("b", "Beta"));
    expect(next).toEqual([
      organization("a", "Acme"),
      organization("b", "Beta"),
    ]);
    expect(list).toEqual([organization("a", "Acme")]);
  });

  it("replaces an organization that already arrived by refetch", () => {
    const list = [organization("a", "Acme"), organization("b", "Old")];
    const next = addOrganization(list, organization("b", "Beta"));
    expect(next).toEqual([
      organization("a", "Acme"),
      organization("b", "Beta"),
    ]);
  });
});
