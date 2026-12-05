import { describe, expect, it, vi } from "vitest";
import type { DocumentState } from "@/editor/core/document";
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
import { expectDefined } from "@/editor/core/test-helpers";

function cardOf(doc: DocumentState) {
  const page = expectDefined(doc.pages[0], "first page");
  return expectDefined(page.nodes.card, "card");
}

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
    expect(cardOf(afterSync).props.fillColor).toBe("#84cc16");
    expect(afterSync.dirty).toContain("card");

    core.dispatch({
      kind: "setPageVariableMode",
      pageId: "page",
      modeId: DARK_MODE_ID,
    });
    const afterMode = core.getSnapshot().doc;
    expect(expectDefined(afterMode.pages[0], "first page").variableModeId).toBe(
      DARK_MODE_ID,
    );
    expect(cardOf(afterMode).props.fillColor).toBe("#65a30d");
    expect(core.hasUnsavedChanges()).toBe(true);
    expect(core.canUndo()).toBe(false);
  });
});

describe("createEditorCore", () => {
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

    const props = cardOf(core.getSnapshot().doc).props;
    expect(props.bindings).toEqual([{ prop: "fillColor", variableId: "lime" }]);
    expect(props.fillColor).toBe("#84cc16");
  });
});

describe("markAgentChanges", () => {
  it("publishes the marks once and ignores identical ones", () => {
    const core = createEditorCore(
      makeDoc([makePage("page", [boundCard()])], []),
    );
    const listener = vi.fn();
    core.subscribe("marks", listener);

    core.markAgentChanges(["card"]);
    core.markAgentChanges(["card"]);
    expect(core.getSnapshot().agentMarks).toEqual(["card"]);
    expect(listener).toHaveBeenCalledTimes(1);

    core.markAgentChanges([]);
    expect(core.getSnapshot().agentMarks).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
