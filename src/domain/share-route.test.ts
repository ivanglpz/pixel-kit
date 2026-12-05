import { describe, expect, it } from "vitest";
import {
  resolveGalleryRoute,
  resolveLegacyProjectRoute,
  resolveProjectShareRoute,
  type ProjectShareLookup,
} from "./share-route";

const LOOKUP: ProjectShareLookup = {
  projectId: "665f1c2b9a1e4b0012345678",
  isPublic: true,
  organizationSlug: "drafs",
  projectSlug: "kawaicoffe",
};

const REQUEST = {
  organizationSlug: "drafs",
  projectSlug: "kawaicoffe",
  locale: "en",
  query: {},
} as const;

describe("resolveProjectShareRoute", () => {
  it("renders the canonical url", () => {
    expect(resolveProjectShareRoute(REQUEST, LOOKUP)).toEqual({
      kind: "render",
    });
  });

  it("redirects an old project slug to the current one", () => {
    expect(
      resolveProjectShareRoute({ ...REQUEST, projectSlug: "old-name" }, LOOKUP),
    ).toEqual({ kind: "redirect", destination: "/o/drafs/project/kawaicoffe" });
  });

  it("redirects an old organization slug and keeps locale and query", () => {
    expect(
      resolveProjectShareRoute(
        {
          ...REQUEST,
          organizationSlug: "old-org",
          locale: "es",
          query: { page: "2" },
        },
        LOOKUP,
      ),
    ).toEqual({
      kind: "redirect",
      destination: "/es/o/drafs/project/kawaicoffe?page=2",
    });
  });
});

describe("resolveProjectShareRoute fallbacks", () => {
  it("sends an id in the project position to the canonical url", () => {
    expect(
      resolveProjectShareRoute(
        { ...REQUEST, projectSlug: LOOKUP.projectId },
        LOOKUP,
      ),
    ).toEqual({ kind: "redirect", destination: "/o/drafs/project/kawaicoffe" });
  });

  it("answers one redirect when both slugs are old", () => {
    expect(
      resolveProjectShareRoute(
        { ...REQUEST, organizationSlug: "old-org", projectSlug: "old-name" },
        LOOKUP,
      ),
    ).toEqual({ kind: "redirect", destination: "/o/drafs/project/kawaicoffe" });
  });

  it("answers not found for unknown and private projects", () => {
    expect(resolveProjectShareRoute(REQUEST, null)).toEqual({
      kind: "not-found",
    });
    expect(
      resolveProjectShareRoute(REQUEST, { ...LOOKUP, isPublic: false }),
    ).toEqual({ kind: "not-found" });
  });
});

const legacy = {
  projectId: LOOKUP.projectId,
  locale: "en",
  query: {},
} as const;

describe("resolveLegacyProjectRoute redirects", () => {
  it("redirects an id url to the canonical slug url", () => {
    expect(resolveLegacyProjectRoute(legacy, LOOKUP)).toEqual({
      kind: "redirect",
      destination: "/o/drafs/project/kawaicoffe",
    });
  });

  it("keeps the query string and the locale in the redirect", () => {
    expect(
      resolveLegacyProjectRoute(
        { ...legacy, locale: "es", query: { v: "1" } },
        LOOKUP,
      ),
    ).toEqual({
      kind: "redirect",
      destination: "/es/o/drafs/project/kawaicoffe?v=1",
    });
  });
});

describe("resolveLegacyProjectRoute fallbacks", () => {
  it("renders in place while the project has no slug yet", () => {
    expect(
      resolveLegacyProjectRoute(legacy, {
        ...LOOKUP,
        projectSlug: null,
        organizationSlug: null,
      }),
    ).toEqual({ kind: "render" });
  });

  it("answers not found without redirecting for private or missing projects", () => {
    expect(resolveLegacyProjectRoute(legacy, null)).toEqual({
      kind: "not-found",
    });
    expect(
      resolveLegacyProjectRoute(legacy, { ...LOOKUP, isPublic: false }),
    ).toEqual({ kind: "not-found" });
  });
});

describe("resolveGalleryRoute", () => {
  const request = { slug: "old", locale: "en", query: {} } as const;

  it("redirects an old organization slug to the current one", () => {
    expect(
      resolveGalleryRoute(request, { isPublic: true, slug: "drafs" }),
    ).toEqual({ kind: "redirect", destination: "/o/drafs" });
  });

  it("renders the current slug and hides private organizations", () => {
    expect(
      resolveGalleryRoute(
        { ...request, slug: "drafs" },
        { isPublic: true, slug: "drafs" },
      ),
    ).toEqual({ kind: "render" });
    expect(
      resolveGalleryRoute(request, { isPublic: false, slug: "drafs" }),
    ).toEqual({ kind: "not-found" });
    expect(resolveGalleryRoute(request, null)).toEqual({ kind: "not-found" });
  });
});
