import { describe, expect, it } from "vitest";
import {
  decideVisibilityUpdate,
  ORGANIZATION_DESCRIPTION_MAX_LENGTH,
  readOrganizationVisibility,
  readPublicOrganizationProfile,
  visibilityErrorField,
  websiteLabel,
} from "./organization-visibility";

const NO_PROFILE_FIELDS = { description: undefined, websiteUrl: undefined };

describe("decideVisibilityUpdate", () => {
  it("publishes with a valid slug, normalized", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: true,
          slug: " Acme ",
        },
        null,
      ),
    ).toEqual({
      kind: "valid",
      visibility: {
        isPublic: true,
        slug: "acme",
        description: "",
        websiteUrl: "",
      },
    });
  });
});

describe("decideVisibilityUpdate current slug", () => {
  const input = { ...NO_PROFILE_FIELDS, isPublic: true, slug: "settings" };

  it("rejects a reserved slug when it is requested as new", () => {
    expect(decideVisibilityUpdate(input, "acme")).toEqual({
      kind: "invalid",
      reason: "reserved",
    });
  });

  it("keeps a reserved slug the organization already has", () => {
    expect(decideVisibilityUpdate(input, "settings")).toMatchObject({
      kind: "valid",
      visibility: { slug: "settings" },
    });
  });
});

describe("decideVisibilityUpdate missing slug", () => {
  it("refuses to publish without a slug", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: true,
          slug: "",
        },
        null,
      ),
    ).toEqual({
      kind: "invalid",
      reason: "slug-required",
    });
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: true,
          slug: null,
        },
        null,
      ),
    ).toEqual({
      kind: "invalid",
      reason: "slug-required",
    });
  });
});

describe("decideVisibilityUpdate private organizations", () => {
  it("requires a slug even for a private organization", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: false,
          slug: "  ",
        },
        null,
      ),
    ).toEqual({ kind: "invalid", reason: "slug-required" });
  });
});

describe("decideVisibilityUpdate private slugs", () => {
  it("keeps the slug of a private organization", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: false,
          slug: "acme",
        },
        null,
      ),
    ).toEqual({
      kind: "valid",
      visibility: {
        isPublic: false,
        slug: "acme",
        description: "",
        websiteUrl: "",
      },
    });
  });
});

describe("decideVisibilityUpdate invalid input", () => {
  it("rejects an invalid slug with its reason", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: true,
          slug: "a",
        },
        null,
      ),
    ).toEqual({
      kind: "invalid",
      reason: "too-short",
    });
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: false,
          slug: "a b c",
        },
        null,
      ),
    ).toEqual({
      kind: "invalid",
      reason: "invalid-characters",
    });
  });
});

describe("decideVisibilityUpdate visibility flag", () => {
  it("rejects a visibility that is not a boolean", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          isPublic: "true",
          slug: "acme",
        },
        null,
      ),
    ).toEqual({
      kind: "invalid",
      reason: "invalid-visibility",
    });
  });
});

const base = { isPublic: true, slug: "acme" };

describe("decideVisibilityUpdate profile fields", () => {
  it("trims the description and keeps it", () => {
    const decision = decideVisibilityUpdate(
      {
        ...NO_PROFILE_FIELDS,
        ...base,
        description: "  We design dashboards.  ",
      },
      null,
    );
    expect(decision).toMatchObject({
      kind: "valid",
      visibility: { description: "We design dashboards." },
    });
  });
});

describe("decideVisibilityUpdate description limit", () => {
  it("rejects a description over the limit", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          ...base,
          description: "a".repeat(ORGANIZATION_DESCRIPTION_MAX_LENGTH + 1),
        },
        null,
      ),
    ).toEqual({ kind: "invalid", reason: "description-too-long" });
  });
});

describe("decideVisibilityUpdate website", () => {
  it("adds https to a bare website and normalizes it", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          ...base,
          websiteUrl: "acme.studio",
        },
        null,
      ),
    ).toMatchObject({
      kind: "valid",
      visibility: { websiteUrl: "https://acme.studio/" },
    });
  });
});

describe("decideVisibilityUpdate website cleanup", () => {
  it("clears an empty website", () => {
    expect(
      decideVisibilityUpdate(
        {
          ...NO_PROFILE_FIELDS,
          ...base,
          websiteUrl: "  ",
        },
        null,
      ),
    ).toMatchObject({ kind: "valid", visibility: { websiteUrl: "" } });
  });

  it("rejects websites that are not plain http links", () => {
    const rejected = [
      "javascript:alert(1)",
      "ftp://acme.studio",
      "https://localhost",
      "https://user:pass@example.com",
      "not a url",
    ];
    rejected.forEach((websiteUrl) => {
      expect(
        decideVisibilityUpdate(
          { ...NO_PROFILE_FIELDS, ...base, websiteUrl },
          null,
        ),
      ).toEqual({
        kind: "invalid",
        reason: "invalid-website",
      });
    });
  });
});

describe("readPublicOrganizationProfile", () => {
  it("returns only the public fields", () => {
    expect(
      readPublicOrganizationProfile({
        name: "Acme",
        slug: "acme",
        description: "Studio",
        websiteUrl: "https://acme.studio/",
      }),
    ).toEqual({
      name: "Acme",
      slug: "acme",
      description: "Studio",
      websiteUrl: "https://acme.studio/",
    });
  });

  it("returns null without a slug", () => {
    expect(readPublicOrganizationProfile({ name: "Acme" })).toBeNull();
  });
});

describe("websiteLabel", () => {
  it("drops the protocol, www and the root slash", () => {
    expect(websiteLabel("https://www.acme.studio/")).toBe("acme.studio");
    expect(websiteLabel("https://acme.studio/work")).toBe("acme.studio/work");
  });
});

describe("readOrganizationVisibility", () => {
  const now = new Date("2026-12-04T00:00:00.000Z");

  it("reads a stored public organization", () => {
    expect(
      readOrganizationVisibility({ isPublic: true, slug: "acme" }, now),
    ).toEqual({
      isPublic: true,
      slug: "acme",
      slugChangeAvailableAt: null,
      description: "",
      websiteUrl: "",
    });
  });

  it("treats legacy organizations without fields as private", () => {
    expect(readOrganizationVisibility({}, now)).toEqual({
      isPublic: false,
      slug: null,
      slugChangeAvailableAt: null,
      description: "",
      websiteUrl: "",
    });
  });

  it("never reports public without a slug", () => {
    expect(readOrganizationVisibility({ isPublic: true }, now)).toEqual({
      isPublic: false,
      slug: null,
      slugChangeAvailableAt: null,
      description: "",
      websiteUrl: "",
    });
  });
});

describe("readOrganizationVisibility cooldown", () => {
  const now = new Date("2026-12-04T00:00:00.000Z");

  it("reports when the slug can change again after the free changes", () => {
    expect(
      readOrganizationVisibility(
        {
          isPublic: true,
          slug: "acme",
          slugChangeCount: 3,
          slugChangedAt: new Date("2026-12-01T00:00:00.000Z"),
        },
        now,
      ).slugChangeAvailableAt,
    ).toBe("2026-12-11T00:00:00.000Z");
  });

  it("reports no wait once the cooldown has passed", () => {
    expect(
      readOrganizationVisibility(
        {
          isPublic: true,
          slug: "acme",
          slugChangeCount: 3,
          slugChangedAt: new Date("2026-10-01T00:00:00.000Z"),
        },
        now,
      ).slugChangeAvailableAt,
    ).toBeNull();
  });
});

describe("visibilityErrorField", () => {
  it("shows each rejection next to the field that caused it", () => {
    expect(visibilityErrorField("slug-taken")).toBe("slug");
    expect(visibilityErrorField("too-short")).toBe("slug");
    expect(visibilityErrorField("description-too-long")).toBe("description");
    expect(visibilityErrorField("invalid-website")).toBe("websiteUrl");
    expect(visibilityErrorField("failed")).toBe("form");
  });
});
