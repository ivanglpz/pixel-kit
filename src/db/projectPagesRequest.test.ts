import { describe, expect, it, vi } from "vitest";
import { readProjectPages } from "./projectPagesRequest";
import { NO_SERVER_TIMING } from "@/utils/server-timing";

const ID = "665f1c2b9a1e4b0012345678";

vi.mock("./projectAccess", () => ({
  authorizeProject: vi.fn(async () => ({ kind: "ok", projectId: ID })),
}));
vi.mock("./projectPages", () => ({
  findProjectPage: vi.fn(),
  findProjectPageRows: vi.fn(async () => []),
  readProjectRevision: vi.fn(),
}));
vi.mock("./shareLinks", () => ({
  readOrganizationSlug: vi.fn(async () => "acme"),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: {
      findById: async () => ({
        id: ID,
        name: "Landing",
        slug: "landing",
        organizationId: "o1",
        storage: "nodes",
        rev: 4,
        currentPageId: null,
        coverPageId: null,
        isPublic: true,
      }),
    },
  })),
}));

describe("readProjectPages", () => {
  it("sends the project slug and the organization slug in the summary", async () => {
    const reply = await readProjectPages("u1", ID, NO_SERVER_TIMING);
    expect(reply.kind).toBe("ok");
    expect(reply.kind === "ok" ? reply.data.summary : null).toMatchObject({
      slug: "landing",
      organizationSlug: "acme",
    });
  });
});
