import { describe, expect, it } from "vitest";
import { exportCodeTool } from "./export-code";

describe("export_code tool metadata", () => {
  it("is a read-only, idempotent tool that returns user content", () => {
    expect({
      name: exportCodeTool.meta.name,
      access: exportCodeTool.meta.access,
      idempotent: exportCodeTool.meta.idempotent,
      returnsUserContent: exportCodeTool.meta.returnsUserContent,
      openWorld: exportCodeTool.meta.openWorld,
    }).toEqual({
      name: "export_code",
      access: "read",
      idempotent: true,
      returnsUserContent: true,
      openWorld: false,
    });
  });

  it("has a title and a description for the directories", () => {
    expect(exportCodeTool.meta.title.trim()).not.toBe("");
    expect(exportCodeTool.meta.description).toContain("react");
    expect(exportCodeTool.meta.description).toContain("html");
  });
});
