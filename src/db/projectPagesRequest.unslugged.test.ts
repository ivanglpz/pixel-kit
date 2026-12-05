import { describe, expect, it, vi } from "vitest";
import { readProjectPages } from "./projectPagesRequest";
import { NO_SERVER_TIMING } from "@/utils/server-timing";

const ID = "665f1c2b9a1e4b0012345678";

const stored = vi.hoisted(() => ({
  project: {
    id: "665f1c2b9a1e4b0012345678",
    name: "Landing page",
    slug: null as string | null,
    organizationId: "o1",
    storage: "nodes",
    rev: 4,
    currentPageId: null,
    coverPageId: null,
    isPublic: true,
  },
}));

vi.mock("./projectAccess", () => ({
  authorizeProject: vi.fn(async () => ({ kind: "ok", projectId: ID })),
}));
vi.mock("./projectPages", () => ({
  findProjectPage: vi.fn(),
  findProjectPageRows: vi.fn(async () => []),
  readProjectRevision: vi.fn(),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    organizations: {
      findById: async () => ({ id: "o1", name: "Acme", slug: null }),
      ensureSlug: async () => ({ id: "o1", name: "Acme", slug: "acme" }),
    },
    projects: {
      findById: async () => stored.project,
      ensureSlug: async (_id: string, slugBase: string) => ({
        ...stored.project,
        slug: slugBase,
      }),
    },
  })),
}));

describe("readProjectPages for a project that predates slugs", () => {
  it("sends a project slug and an organization slug in the summary", async () => {
    const reply = await readProjectPages("u1", ID, NO_SERVER_TIMING);
    expect(reply.kind === "ok" ? reply.data.summary : null).toMatchObject({
      slug: "landing-page",
      organizationSlug: "acme",
    });
  });
});
