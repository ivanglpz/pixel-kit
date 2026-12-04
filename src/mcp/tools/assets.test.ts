import { describe, expect, it } from "vitest";
import { listAssetsTool, uploadImageFromUrlTool } from "./assets";

const EXPECTED = [
  {
    tool: listAssetsTool,
    name: "list_assets",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: uploadImageFromUrlTool,
    name: "upload_image_from_url",
    access: "write",
    idempotent: false,
    returnsUserContent: false,
    openWorld: true,
  },
] as const;

describe("assets tool metadata", () => {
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
