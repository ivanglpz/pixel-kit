import { describe, expect, it } from "vitest";
import { listComponentsTool } from "./list-components";

const EXPECTED = [
  {
    tool: listComponentsTool,
    name: "list_components",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
] as const;

describe("list-components tool metadata", () => {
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
});
