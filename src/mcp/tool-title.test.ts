import { describe, expect, it } from "vitest";
import { toolTitleOf } from "./tool-title";

describe("toolTitleOf", () => {
  it("returns the registry title of a tool", () => {
    expect(toolTitleOf("get_project")).toBe("Get project");
  });

  it("falls back for tools that no longer exist", () => {
    expect(toolTitleOf("removed_tool")).toBe("Unknown tool");
  });
});
