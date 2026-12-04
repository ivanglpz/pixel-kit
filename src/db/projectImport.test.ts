import { describe, expect, it, vi } from "vitest";
import { rowsToDocumentState } from "@/editor/document";
import { importGuestProject } from "./projectImport";

const create = vi.hoisted(() => vi.fn(async () => ({ id: "p1" })));

vi.mock("./projectDocument", () => ({ writeDocument: vi.fn() }));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: { findByGuestImport: vi.fn(async () => null) },
    transaction: async (
      run: (tx: Readonly<Record<string, unknown>>) => Promise<unknown>,
    ) => run({ projects: { create } }),
  })),
}));

describe("importGuestProject", () => {
  it("gives the imported project a slug base from its name", async () => {
    const result = await importGuestProject({
      userId: "u1",
      body: {
        name: "My Draft",
        organizationId: "o1",
        importId: "i1",
        droppedCount: 0,
        doc: rowsToDocumentState({ pages: [], nodes: [] }, null),
      },
    });
    expect(result.kind).toBe("created");
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ slugBase: "my-draft" }),
    );
  });
});
