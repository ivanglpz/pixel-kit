import { describe, expect, it } from "vitest";
import { screenshotTool } from "./screenshot";

const EXPECTED = [
  {
    tool: screenshotTool,
    name: "screenshot",
    access: "read",
    idempotent: true,
    returnsUserContent: false,
    openWorld: false,
  },
] as const;

describe("screenshot tool metadata", () => {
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
