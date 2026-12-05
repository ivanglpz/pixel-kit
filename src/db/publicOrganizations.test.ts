import { describe, expect, it, vi } from "vitest";
import { findPublicOrganizationGallery } from "./publicOrganizations";

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    organizations: {
      findPublicBySlug: async () => ({
        id: "o1",
        name: "Acme",
        slug: "acme",
        description: null,
        websiteUrl: null,
      }),
    },
    projects: {
      listPublicByOrganization: async () => [
        {
          id: "p1",
          name: "One",
          slug: "one",
          previewUrl: null,
          updatedAt: null,
        },
        {
          id: "p2",
          name: "Two",
          slug: null,
          previewUrl: null,
          updatedAt: null,
        },
      ],
      countPublicByOrganization: async () => 2,
    },
  })),
}));

describe("findPublicOrganizationGallery", () => {
  it("links each design to its canonical path", async () => {
    const gallery = await findPublicOrganizationGallery("acme");
    expect(gallery?.projects.map((project) => project.path)).toEqual([
      "/o/acme/project/one",
      "/project/p2",
    ]);
  });
});
