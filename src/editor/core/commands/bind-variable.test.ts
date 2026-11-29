import { describe, expect, it } from "vitest";
import { createEditorCore } from "@/editor/core/session";
import { reduceCommand } from "@/editor/core/reducer";
import {
  color,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  makeCollection,
  makeDoc,
  makeNode,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";

const LIME = makeVariable("lime", "brand/lime", "color", {
  [LIGHT_MODE_ID]: color("#a3e635"),
  [DARK_MODE_ID]: color("#65a30d"),
});

const COLLECTION = makeCollection([LIME]);

function docWith(props: Parameters<typeof makeNode>[3]) {
  return makeDoc(
    [makePage("page", [makeNode("card", null, [], props)])],
    [COLLECTION],
  );
}

describe("bindVariable", () => {
  it("writes the binding and the resolved literal in a single patch", () => {
    const core = createEditorCore(docWith({ fillColor: "#ffffff" }));

    const result = core.dispatch({
      kind: "bindVariable",
      pageId: "page",
      nodeIds: ["card"],
      prop: "fillColor",
      variableId: "lime",
    });
    const bound = core.getSnapshot().doc.pages[0].nodes.card.props;

    expect(result.kind).toBe("ok");
    expect(bound.fillColor).toBe("#a3e635");
    expect(bound.bindings).toEqual([{ prop: "fillColor", variableId: "lime" }]);

    core.undo();
    const restored = core.getSnapshot().doc.pages[0].nodes.card.props;
    expect(restored.fillColor).toBe("#ffffff");
    expect(restored.bindings).toEqual([]);
    expect(core.canUndo()).toBe(false);
  });

  it("unbinds with variableId null without changing the literal", () => {
    const doc = docWith({
      fillColor: "#a3e635",
      bindings: [{ prop: "fillColor", variableId: "lime" }],
    });

    const result = reduceCommand(doc, {
      kind: "bindVariable",
      pageId: "page",
      nodeIds: ["card"],
      prop: "fillColor",
      variableId: null,
    });

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    const props = result.doc.pages[0].nodes.card.props;
    expect(props.bindings).toEqual([]);
    expect(props.fillColor).toBe("#a3e635");
  });

  it("rejects binding a color to gap as incompatible-variable", () => {
    const result = reduceCommand(docWith({}), {
      kind: "bindVariable",
      pageId: "page",
      nodeIds: ["card"],
      prop: "gap",
      variableId: "lime",
    });

    expect(result).toEqual({
      kind: "rejected",
      reason: "incompatible-variable",
    });
  });
});
