import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  planLegacyProjectPage,
  planPublicProjectPage,
} from "./publicProjectPage";
import { findLegacyShareLookup, findProjectShareLookup } from "./shareLinks";

const ID = "665f1c2b9a1e4b0012345678";

vi.mock("@/utils/report-error", () => ({ reportError: vi.fn() }));
vi.mock("./shareLinks", () => ({
  findLegacyShareLookup: vi.fn(),
  findProjectShareLookup: vi.fn(),
}));
vi.mock("./publicProjects", () => ({
  findPublicProjectShare: vi.fn(async () => null),
  findPublicProjectIndex: vi.fn(async () => ({ kind: "not-found" })),
}));

const LOOKUP = {
  projectId: ID,
  isPublic: true,
  organizationSlug: "drafs",
  projectSlug: "kawaicoffe",
} as const;

const SLUG_REQUEST = {
  organizationSlug: "drafs",
  projectSlug: "old-name",
  locale: "en",
  query: {},
} as const;

describe("planLegacyProjectPage", () => {
  beforeEach(() => vi.mocked(findLegacyShareLookup).mockReset());

  it("redirects an id url to the canonical url keeping locale and query", async () => {
    vi.mocked(findLegacyShareLookup).mockResolvedValue(LOOKUP);
    expect(
      await planLegacyProjectPage({
        projectId: ID,
        locale: "es",
        query: { v: "1" },
      }),
    ).toEqual({
      kind: "redirect",
      destination: "/es/o/drafs/project/kawaicoffe?v=1",
    });
  });

  it("answers 404 without redirecting when the project is private or missing", async () => {
    vi.mocked(findLegacyShareLookup).mockResolvedValue({
      ...LOOKUP,
      isPublic: false,
    });
    const plan = await planLegacyProjectPage({
      projectId: ID,
      locale: "en",
      query: {},
    });
    expect(plan).toMatchObject({ kind: "page", status: 404 });
  });
});

describe("planPublicProjectPage", () => {
  beforeEach(() => vi.mocked(findProjectShareLookup).mockReset());

  it("redirects an old project slug to the current one", async () => {
    vi.mocked(findProjectShareLookup).mockResolvedValue(LOOKUP);
    expect(await planPublicProjectPage(SLUG_REQUEST)).toEqual({
      kind: "redirect",
      destination: "/o/drafs/project/kawaicoffe",
    });
  });

  it("answers 404 for an unknown project", async () => {
    vi.mocked(findProjectShareLookup).mockResolvedValue(null);
    expect(await planPublicProjectPage(SLUG_REQUEST)).toMatchObject({
      kind: "page",
      status: 404,
    });
  });

  it("answers 503 without caching when the lookup fails", async () => {
    vi.mocked(findProjectShareLookup).mockImplementation(async () => {
      throw new Error("down");
    });
    expect(await planPublicProjectPage(SLUG_REQUEST)).toMatchObject({
      kind: "page",
      status: 503,
      cacheControl: null,
    });
  });
});
