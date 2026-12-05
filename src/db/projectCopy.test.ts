import { describe, expect, it, vi } from "vitest";
import { duplicateProject } from "./projectCopy";

const create = vi.hoisted(() =>
  vi.fn(async (input: { readonly name: string }) => ({
    id: "p2",
    name: input.name,
    slug: "landing-copy",
    organizationId: "o1",
    rev: 1,
    coverPageId: null,
  })),
);

vi.mock("./assets", () => ({
  copyProjectAssets: vi.fn(),
  copyRemixAssets: vi.fn(),
}));
vi.mock("./projectDocument", () => ({
  readDocumentState: vi.fn(async () => ({
    kind: "loaded",
    doc: { pages: [] },
  })),
  writeDocument: vi.fn(),
}));
vi.mock("./shareLinks", () => ({
  readOrganizationSlug: vi.fn(async () => "acme"),
}));
vi.mock("./projectResponse", () => ({
  toProjectResponse: vi.fn(
    (project: Readonly<object>, organizationSlug: string | null) => ({
      ...project,
      organizationSlug,
    }),
  ),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: {
      findById: async () => ({
        id: "p1",
        name: "Landing",
        organizationId: "o1",
        previewUrl: null,
        version: 1,
        mode: "DESIGN_MODE",
      }),
    },
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) => run({ projects: { create } }),
  })),
}));

describe("duplicateProject", () => {
  it("asks for a slug from the copy name and returns the organization slug", async () => {
    const result = await duplicateProject("p1", "u1");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Landing copy",
        slugBase: "landing-copy",
      }),
    );
    expect(result).toMatchObject({
      kind: "duplicated",
      project: { slug: "landing-copy", organizationSlug: "acme" },
    });
  });
});
