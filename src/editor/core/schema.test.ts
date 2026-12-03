import { describe, expect, it } from "vitest";
import { parsePageRow } from "@/editor/core/records";
import { parseNodeProps, parseProjectDocument } from "@/editor/core/schema";
import { expectDefined } from "@/editor/core/test-helpers";

function v2Project(state: Readonly<Record<string, unknown>>): unknown {
  return {
    schemaVersion: 2,
    DESIGN_MODE: {
      ID: "page",
      LIST: [
        {
          id: "page",
          name: "Page",
          color: "#242424",
          isVisible: true,
          SHAPES: {
            LIST: [
              { id: "card", state: { id: "card", tool: "FRAME", ...state } },
            ],
          },
          VIEWPORT: { SCALE: { x: 1, y: 1 }, POSITION: { x: 0, y: 0 } },
        },
      ],
    },
  };
}

describe("parseProjectDocument", () => {
  it("migrates a v2 project without bindings or variableModeId to v3 with [] and null", () => {
    const result = parseProjectDocument(v2Project({ fillColor: "#ff0000" }));

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.project.schemaVersion).toBe(3);
    const page = expectDefined(result.project.pages[0], "first page");
    const root = expectDefined(page.roots[0], "first root");
    expect(page.variableModeId).toBeNull();
    expect(root.props.bindings).toEqual([]);
    expect(root.props.fillColor).toBe("#ff0000");
  });

  it("drops a binding with an unknown prop or an empty id without dropping the node", () => {
    const result = parseProjectDocument(
      v2Project({
        bindings: [
          { prop: "fillColor", variableId: "lime" },
          { prop: "rotation", variableId: "angle" },
          { prop: "gap", variableId: "" },
        ],
      }),
    );

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.dropped).toEqual([]);
    const page = expectDefined(result.project.pages[0], "first page");
    expect(expectDefined(page.roots[0], "first root").props.bindings).toEqual([
      { prop: "fillColor", variableId: "lime" },
    ]);
  });
});

describe("component fields in v3 rows", () => {
  it("reads rows without component, instance or role as null and canvas", () => {
    const props = parseNodeProps({ label: "Card", fillColor: "#ff0000" });
    const page = parsePageRow({ pageId: "page", rootIds: [] });

    expect(props.component).toBeNull();
    expect(props.instance).toBeNull();
    expect(page?.role).toBe("canvas");
  });

  it("drops a malformed instance and keeps the layer as a missing instance", () => {
    const props = parseNodeProps({
      label: "Broken",
      instance: { componentId: 42, overrides: "nope" },
    });

    expect(props.instance).toBeNull();
    expect(props.label).toBe("Broken");
  });
});
