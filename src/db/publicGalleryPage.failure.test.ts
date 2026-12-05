import { describe, expect, it, vi } from "vitest";
import { planPublicGalleryPage } from "./publicGalleryPage";

vi.mock("@/utils/report-error", () => ({ reportError: () => undefined }));
vi.mock("./shareLinks", () => ({
  findGalleryLookup: async () => {
    throw new Error("down");
  },
}));
vi.mock("./publicOrganizations", () => ({
  findPublicOrganizationGallery: async () => null,
}));

describe("planPublicGalleryPage when the route lookup fails", () => {
  it("still renders the page", async () => {
    const plan = await planPublicGalleryPage({
      slug: "old",
      locale: "es",
      query: { page: "2" },
    });
    expect(plan.kind).toBe("page");
  });
});
