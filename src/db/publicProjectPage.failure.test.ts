import { describe, expect, it, vi } from "vitest";
import { planPublicProjectPage } from "./publicProjectPage";

vi.mock("@/utils/report-error", () => ({ reportError: () => undefined }));
vi.mock("./shareLinks", () => ({
  findLegacyShareLookup: async () => {
    throw new Error("down");
  },
  findProjectShareLookup: async () => {
    throw new Error("down");
  },
}));
vi.mock("./publicProjects", () => ({
  findPublicProjectShare: async () => null,
  findPublicProjectIndex: async () => ({ kind: "not-found" }),
}));

describe("planPublicProjectPage when the lookup fails", () => {
  it("answers 503 without caching", async () => {
    const plan = await planPublicProjectPage({
      organizationSlug: "drafs",
      projectSlug: "old-name",
      locale: "en",
      query: {},
    });
    expect(plan).toMatchObject({
      kind: "page",
      status: 503,
      cacheControl: null,
    });
  });
});
