import { describe, expect, it, vi } from "vitest";
import {
  organizationSharePath,
  projectSharePathOf,
} from "@/domain/share-paths";
import { findPublicProjectShare } from "./publicProjects";

const ID = "665f1c2b9a1e4b0012345678";

const state = vi.hoisted(() => ({
  project: { id: "665f1c2b9a1e4b0012345678", name: "Landing" },
  read: vi.fn<() => Promise<Record<string, unknown> | null>>(),
}));

vi.mock("./projectPages", () => ({
  findProjectPage: vi.fn(),
  findProjectPageRows: vi.fn(),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: {
      findPublicById: () => state.read(),
      ensureSlug: async () => ({ ...state.project, slug: "landing" }),
    },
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

  it("gives the project a slug the first time it has none", async () => {
    state.read.mockResolvedValue(record(null, "acme"));
    const share = await findPublicProjectShare(ID);
    expect(share?.path).toBe(
      projectSharePathOf({
        kind: "slug",
        projectSlug: "landing",
        organizationSlug: "acme",
      }),
    );
  });

  it("answers null for ids that are not valid or not public", async () => {
    expect(await findPublicProjectShare("nope")).toBeNull();
    state.read.mockResolvedValue(null);
    expect(await findPublicProjectShare(ID)).toBeNull();
  });
});
