import { describe, expect, it, vi } from "vitest";
import { deleteProjectWithDocuments } from "./projectDeletion";

const calls = vi.hoisted(() => ({
  release: vi.fn(async () => undefined),
  deleteMany: vi.fn(async () => 1),
}));

vi.mock("./assets", () => ({ deleteProjectAssets: vi.fn() }));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) =>
      run({
        documents: { deleteForProjects: vi.fn() },
        slugs: { releaseProjectSlugs: calls.release },
        projects: { deleteMany: calls.deleteMany },
      }),
  })),
}));

describe("deleteProjectWithDocuments", () => {
  it("releases the project slugs together with the project", async () => {
    expect(await deleteProjectWithDocuments("p1")).toBe(true);
    expect(calls.release).toHaveBeenCalledWith(["p1"]);
    expect(calls.deleteMany).toHaveBeenCalledWith(["p1"]);
  });
});
