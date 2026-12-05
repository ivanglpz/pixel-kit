import { describe, expect, it } from "vitest";
import {
  canvasPage,
  documentOf,
  node,
} from "@/editor/core/components/test-fixtures";
import { createEditorCore } from "@/editor/core/session";
import { exportCurrentCode } from "./export-code";

const PAGE_ID = "page";

function coreWithTwoFrames() {
  return createEditorCore(
    documentOf([
      canvasPage(PAGE_ID, [
        node("one", null, [], { x: 0, y: 0, width: 50, height: 50 }),
        node("two", null, [], { x: 100, y: 0, width: 50, height: 50 }),
      ]),
    ]),
  );
}

describe("exportCurrentCode", () => {
  it("exports only the selected layers for the selection scope", () => {
    const core = coreWithTwoFrames();
    core.select(["two"]);

    const result = exportCurrentCode(core, "html", "selection");

    expect(result?.layerCount).toBe(1);
    expect(result?.code).toContain('data-layer="two"');
    expect(result?.code).not.toContain('data-layer="one"');
  });

  it("exports every layer of the current page for the page scope", () => {
    const result = exportCurrentCode(coreWithTwoFrames(), "html", "page");

    expect(result?.layerCount).toBe(2);
    expect(result?.code).toContain('data-layer="Page"');
  });

  it("returns null for the selection scope when nothing is selected", () => {
    expect(
      exportCurrentCode(coreWithTwoFrames(), "react", "selection"),
    ).toBeNull();
  });
});
