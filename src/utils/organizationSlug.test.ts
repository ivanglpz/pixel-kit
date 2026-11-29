import { describe, expect, it } from "vitest";
import {
  checkOrganizationSlug,
  readOrganizationSlugParam,
  suggestOrganizationSlug,
} from "@/utils/organizationSlug";

describe("checkOrganizationSlug", () => {
  it.each(["acme", "acme-studio", "a1b", "team-2026-design"])(
    "accepts %s",
    (slug) => {
      expect(checkOrganizationSlug(slug)).toEqual({ kind: "valid", slug });
    },
  );

  it("normalizes case and surrounding spaces", () => {
    expect(checkOrganizationSlug("  Acme-Studio ")).toEqual({
      kind: "valid",
      slug: "acme-studio",
    });
  });

  it.each([
    ["ab", "too-short"],
    ["a".repeat(41), "too-long"],
    ["-acme", "invalid-characters"],
    ["acme-", "invalid-characters"],
    ["ac--me", "invalid-characters"],
    ["acme studio", "invalid-characters"],
    ["acmé", "invalid-characters"],
    ["acme/../x", "invalid-characters"],
  ] as const)("rejects %s as %s", (value, reason) => {
    expect(checkOrganizationSlug(value)).toEqual({ kind: "invalid", reason });
  });

  it("rejects values that are not strings", () => {
    expect(checkOrganizationSlug(["acme"])).toEqual({
      kind: "invalid",
      reason: "invalid-characters",
    });
    expect(checkOrganizationSlug(undefined).kind).toBe("invalid");
  });
});

describe("suggestOrganizationSlug", () => {
  it("turns a name into a valid slug", () => {
    expect(suggestOrganizationSlug("  Diseño & Co. Studio! ")).toBe(
      "diseno-co-studio",
    );
  });

  it("keeps the suggestion within the max length without a trailing hyphen", () => {
    const suggestion = suggestOrganizationSlug(`${"a".repeat(39)} bcd`);
    expect(suggestion).toBe("a".repeat(39));
    expect(checkOrganizationSlug(suggestion).kind).toBe("valid");
  });
});

describe("readOrganizationSlugParam", () => {
  it("returns the slug for a valid route param", () => {
    expect(readOrganizationSlugParam("acme")).toBe("acme");
  });

  it("returns null for an array or an invalid slug", () => {
    expect(readOrganizationSlugParam(["acme"])).toBeNull();
    expect(readOrganizationSlugParam("Not valid")).toBeNull();
    expect(readOrganizationSlugParam(undefined)).toBeNull();
  });
});
