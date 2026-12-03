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
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: true,
        slug: " Acme ",
      }),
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

describe("decideVisibilityUpdate missing slug", () => {
  it("refuses to publish without a slug", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: true,
        slug: "",
      }),
    ).toEqual({
      kind: "invalid",
      reason: "slug-required",
    });
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: true,
        slug: null,
      }),
    ).toEqual({
      kind: "invalid",
      reason: "slug-required",
    });
  });

});

describe("decideVisibilityUpdate private organizations", () => {
  it("keeps a private organization without a slug", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: false,
        slug: "  ",
      }),
    ).toEqual({
      kind: "valid",
      visibility: {
        isPublic: false,
        slug: null,
        description: "",
        websiteUrl: "",
      },
    });
  });

  it("keeps the slug of a private organization", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: false,
        slug: "acme",
      }),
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
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: true,
        slug: "a",
      }),
    ).toEqual({
      kind: "invalid",
      reason: "too-short",
    });
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: false,
        slug: "a b c",
      }),
    ).toEqual({
      kind: "invalid",
      reason: "invalid-characters",
    });
  });

  it("rejects a visibility that is not a boolean", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        isPublic: "true",
        slug: "acme",
      }),
    ).toEqual({
      kind: "invalid",
      reason: "invalid-visibility",
    });
  });
});

const base = { isPublic: true, slug: "acme" };

describe("decideVisibilityUpdate profile fields", () => {
  it("trims the description and keeps it", () => {
    const decision = decideVisibilityUpdate({
      ...NO_PROFILE_FIELDS,
      ...base,
      description: "  We design dashboards.  ",
    });
    expect(decision).toMatchObject({
      kind: "valid",
      visibility: { description: "We design dashboards." },
    });
  });

  it("rejects a description over the limit", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        ...base,
        description: "a".repeat(ORGANIZATION_DESCRIPTION_MAX_LENGTH + 1),
      }),
    ).toEqual({ kind: "invalid", reason: "description-too-long" });
  });

});

describe("decideVisibilityUpdate website", () => {
  it("adds https to a bare website and normalizes it", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        ...base,
        websiteUrl: "acme.studio",
      }),
    ).toMatchObject({
      kind: "valid",
      visibility: { websiteUrl: "https://acme.studio/" },
    });
  });

  it("clears an empty website", () => {
    expect(
      decideVisibilityUpdate({
        ...NO_PROFILE_FIELDS,
        ...base,
        websiteUrl: "  ",
      }),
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
        decideVisibilityUpdate({ ...NO_PROFILE_FIELDS, ...base, websiteUrl }),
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
  it("reads a stored public organization", () => {
    expect(
      readOrganizationVisibility({ isPublic: true, slug: "acme" }),
    ).toEqual({
      isPublic: true,
      slug: "acme",
      description: "",
      websiteUrl: "",
    });
  });

  it("treats legacy organizations without fields as private", () => {
    expect(readOrganizationVisibility({})).toEqual({
      isPublic: false,
      slug: null,
      description: "",
      websiteUrl: "",
    });
  });

  it("never reports public without a slug", () => {
    expect(readOrganizationVisibility({ isPublic: true })).toEqual({
      isPublic: false,
      slug: null,
      description: "",
      websiteUrl: "",
    });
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
