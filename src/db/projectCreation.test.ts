import { describe, expect, it, vi } from "vitest";
import {
  createProjectWithFirstPage,
  createProjectWithPrompt,
} from "./projectCreation";

const create = vi.hoisted(() =>
  vi.fn(async () => ({
    id: "p1",
    name: "Landing page",
    slug: "landing-page",
    organizationId: "o1",
    rev: 1,
    coverPageId: null,
  })),
);

vi.mock("./shareLinks", () => ({
  readOrganizationSlug: vi.fn(async () => "acme"),
}));
vi.mock("./projectResponse", () => ({
  toProjectResponse: vi.fn(
    (project: object, organizationSlug: string | null) => ({
      ...project,
      organizationSlug,
    }),
  ),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) =>
      run({
        projects: { create },
        documents: { applyOps: vi.fn() },
      }),
  })),
}));

describe("createProjectWithFirstPage", () => {
  it("asks for a slug from the name and returns the organization slug", async () => {
    const created = await createProjectWithFirstPage({
      name: "Landing page",
      organizationId: "o1",
      userId: "u1",
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ slugBase: "landing-page" }),
    );
    expect(created.project).toMatchObject({
      slug: "landing-page",
      organizationSlug: "acme",
    });
  });

  it("saves an empty prompt when none is given", async () => {
    create.mockClear();
    await createProjectWithFirstPage({
      name: "Landing page",
      organizationId: "o1",
      userId: "u1",
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: "" }),
    );
  });

  it("saves the prompt the agent passes", async () => {
    create.mockClear();
    await createProjectWithPrompt({
      name: "Landing page",
      organizationId: "o1",
      userId: "u1",
      prompt: "A landing for a coffee shop",
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: "A landing for a coffee shop" }),
    );
  });
});
