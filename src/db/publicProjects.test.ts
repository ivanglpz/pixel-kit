import { describe, expect, it, vi } from "vitest";
import {
  organizationSharePath,
  projectSharePathOf,
} from "@/domain/share-paths";
import { findPublicProjectShare } from "./publicProjects";

const ID = "665f1c2b9a1e4b0012345678";

const state = vi.hoisted(() => ({
  read: vi.fn<() => Promise<Record<string, unknown> | null>>(),
}));

vi.mock("./projectPages", () => ({
  findProjectPage: vi.fn(),
  findProjectPageRows: vi.fn(),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: { findPublicById: () => state.read() },
  })),
}));

function record(slug: string | null, organizationSlug: string | null) {
  return {
    project: {
      id: ID,
      name: "Landing",
      slug,
      previewUrl: null,
      updatedAt: null,
    },
    author: null,
    publicOrganization: null,
    organizationSlug,
  };
}

describe("findPublicProjectShare", () => {
  it("uses the canonical slug path", async () => {
    state.read.mockResolvedValue(record("landing", "acme"));
    const share = await findPublicProjectShare(ID);
    expect(share?.path).toBe(
      projectSharePathOf({
        kind: "slug",
        projectSlug: "landing",
        organizationSlug: "acme",
      }),
    );
    expect(share?.path).not.toBe(organizationSharePath("acme"));
  });

  it("falls back to the id path while the project has no slug", async () => {
    state.read.mockResolvedValue(record(null, "acme"));
    const share = await findPublicProjectShare(ID);
    expect(share?.path).toContain(ID);
  });

  it("answers null for ids that are not valid or not public", async () => {
    expect(await findPublicProjectShare("nope")).toBeNull();
    state.read.mockResolvedValue(null);
    expect(await findPublicProjectShare(ID)).toBeNull();
  });
});
