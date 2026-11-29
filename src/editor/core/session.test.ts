import { describe, expect, it } from "vitest";
import { createEditorCore } from "@/editor/core/session";
import { buildVariableIndex } from "@/editor/core/variables/resolve";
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

function palette(lime: string, ink: string) {
  return makeCollection([
    makeVariable("lime", "brand/lime", "color", {
      [LIGHT_MODE_ID]: color(lime),
      [DARK_MODE_ID]: color("#65a30d"),
    }),
    makeVariable("ink", "brand/ink", "color", {
      [LIGHT_MODE_ID]: color(ink),
      [DARK_MODE_ID]: color(ink),
    }),
  ]);
}

function boundCard() {
  return makeNode("card", null, [], {
    fillColor: "#a3e635",
    bindings: [{ prop: "fillColor", variableId: "lime" }],
  });
}

describe("createEditorCore", () => {
  it("keeps syncVariables and setPageVariableMode out of undo but marks nodes dirty", () => {
    const core = createEditorCore(
      makeDoc(
        [makePage("page", [boundCard()])],
        [palette("#a3e635", "#111111")],
      ),
    );

    core.setVariables(buildVariableIndex([palette("#84cc16", "#111111")]));
    const afterSync = core.getSnapshot().doc;
    expect(afterSync.pages[0].nodes.card.props.fillColor).toBe("#84cc16");
    expect(afterSync.dirty).toContain("card");

    core.dispatch({
      kind: "setPageVariableMode",
      pageId: "page",
      modeId: DARK_MODE_ID,
    });
    const afterMode = core.getSnapshot().doc;
    expect(afterMode.pages[0].variableModeId).toBe(DARK_MODE_ID);
    expect(afterMode.pages[0].nodes.card.props.fillColor).toBe("#65a30d");
    expect(core.hasUnsavedChanges()).toBe(true);
    expect(core.canUndo()).toBe(false);
  });

  it("re-resolves the literal with the new value when undoing a bindVariable after the variable changed", () => {
    const core = createEditorCore(
      makeDoc(
        [makePage("page", [boundCard()])],
        [palette("#a3e635", "#111111")],
      ),
    );

    core.dispatch({
      kind: "bindVariable",
      pageId: "page",
      nodeIds: ["card"],
      prop: "fillColor",
      variableId: "ink",
    });
    core.setVariables(buildVariableIndex([palette("#84cc16", "#111111")]));
    core.undo();

    const props = core.getSnapshot().doc.pages[0].nodes.card.props;
    expect(props.bindings).toEqual([{ prop: "fillColor", variableId: "lime" }]);
    expect(props.fillColor).toBe("#84cc16");
  });
});
