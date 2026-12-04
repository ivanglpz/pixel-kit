import { beforeEach, describe, expect, it, vi } from "vitest";
import { planPublicGalleryPage } from "./publicGalleryPage";
import { findGalleryLookup } from "./shareLinks";

vi.mock("@/utils/report-error", () => ({ reportError: vi.fn() }));
vi.mock("./shareLinks", () => ({ findGalleryLookup: vi.fn() }));
vi.mock("./publicOrganizations", () => ({
  findPublicOrganizationGallery: vi.fn(async () => null),
}));

const REQUEST = { slug: "old", locale: "es", query: { page: "2" } } as const;

describe("planPublicGalleryPage", () => {
  beforeEach(() => vi.mocked(findGalleryLookup).mockReset());

  it("redirects an old organization slug keeping the locale and the query", async () => {
    vi.mocked(findGalleryLookup).mockResolvedValue({
      isPublic: true,
      slug: "drafs",
    });
    expect(await planPublicGalleryPage(REQUEST)).toEqual({
      kind: "redirect",
      destination: "/es/o/drafs?page=2",
    });
  });

  it("answers 404 for an organization that is not public", async () => {
    vi.mocked(findGalleryLookup).mockResolvedValue(null);
    expect(await planPublicGalleryPage(REQUEST)).toMatchObject({
      kind: "page",
      status: 404,
    });
  });

  it("still renders when the route lookup fails", async () => {
    vi.mocked(findGalleryLookup).mockImplementation(async () => {
      throw new Error("down");
    });
    expect((await planPublicGalleryPage(REQUEST)).kind).toBe("page");
  });
});
