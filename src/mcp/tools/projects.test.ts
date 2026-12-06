import { describe, expect, it } from "vitest";
import {
  listProjectsTool,
  getProjectTool,
  createProjectTool,
  renameProjectTool,
  setProjectPromptTool,
  deleteProjectTool,
} from "./projects";

const EXPECTED = [
  {
    tool: listProjectsTool,
    name: "list_projects",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: getProjectTool,
    name: "get_project",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: createProjectTool,
    name: "create_project",
    access: "write",
    idempotent: false,
    returnsUserContent: false,
    openWorld: false,
  },
  {
    tool: renameProjectTool,
    name: "rename_project",
    access: "write",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: setProjectPromptTool,
    name: "set_project_prompt",
    access: "write",
    idempotent: true,
    returnsUserContent: true,
    openWorld: true,
  },
  {
    tool: deleteProjectTool,
    name: "delete_project",
    access: "destructive",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
] as const;

describe("projects tool metadata", () => {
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

  it("tells that set_project_prompt publishes and needs an explicit request", () => {
    const description = setProjectPromptTool.meta.description;
    expect(description).toContain("public");
    expect(description).toContain("explicitly asks");
  });

  it("explains the confirm code of its destructive paths", () => {
    const described = EXPECTED.filter((row) =>
      ["delete_project"].includes(row.name),
    );

    expect(described.length).toBeGreaterThan(0);
    for (const row of described) {
      expect(row.tool.meta.description).toContain("confirm code");
    }
  });
});
