import { describe, expect, it } from "vitest";
import {
  listVariablesTool,
  createVariableTool,
  updateVariableTool,
  deleteVariableTool,
} from "./variables";

const EXPECTED = [
  {
    tool: listVariablesTool,
    name: "list_variables",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: createVariableTool,
    name: "create_variable",
    access: "write",
    idempotent: false,
    returnsUserContent: false,
    openWorld: false,
  },
  {
    tool: updateVariableTool,
    name: "update_variable",
    access: "destructive",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: deleteVariableTool,
    name: "delete_variable",
    access: "destructive",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
] as const;

describe("variables tool metadata", () => {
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
      ["delete_variable"].includes(row.name),
    );

    expect(described.length).toBeGreaterThan(0);
    for (const row of described) {
      expect(row.tool.meta.description).toContain("confirm code");
    }
  });
});
