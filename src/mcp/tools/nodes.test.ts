import { describe, expect, it } from "vitest";
import { getPageTreeTool, getNodesTool, applyOperationsTool } from "./nodes";

const EXPECTED = [
  {
    tool: getPageTreeTool,
    name: "get_page_tree",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: getNodesTool,
    name: "get_nodes",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: applyOperationsTool,
    name: "apply_operations",
    access: "destructive",
    idempotent: false,
    returnsUserContent: true,
    openWorld: false,
  },
] as const;

describe("nodes tool metadata", () => {
  it("keeps name, access and hints", () => {
    const actual = EXPECTED.map((row) => ({
      name: row.tool.meta.name,
      access: row.tool.meta.access,
      idempotent: row.tool.meta.idempotent,
      returnsUserContent: row.tool.meta.returnsUserContent,
      openWorld: row.tool.meta.openWorld,
    }));

    expect(actual).toEqual(
      EXPECTED.map((row) => ({
        name: row.name,
        access: row.access,
        idempotent: row.idempotent,
        returnsUserContent: row.returnsUserContent,
        openWorld: row.openWorld,
      })),
    );
  });

  it("has a title and a description for the directories", () => {
    for (const row of EXPECTED) {
      expect(row.tool.meta.title.trim()).not.toBe("");
      expect(row.tool.meta.description.trim()).not.toBe("");
    }
  });

  it("explains the confirm code of its destructive paths", () => {
    const described = EXPECTED.filter((row) =>
      ["apply_operations"].includes(row.name),
    );

    expect(described.length).toBeGreaterThan(0);
    for (const row of described) {
      expect(row.tool.meta.description).toContain("confirm code");
    }
  });
});
