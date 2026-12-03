import { describe, expect, it } from "vitest";
import { reduceCommand } from "@/editor/core/reducer";
import { buildVariableIndex } from "@/editor/core/variables/resolve";
import {
  amount,
  DARK_MODE_ID,
  LIGHT_MODE_ID,
  makeCollection,
  makeDoc,
  makeNode,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";
import { expectDefined } from "@/editor/core/test-helpers";

function gapCollection(value: number) {
  return makeCollection([
    makeVariable("gap", "space/gap", "number", {
      [LIGHT_MODE_ID]: amount(value),
      [DARK_MODE_ID]: amount(value),
    }),
  ]);
}

describe("reduceCommand with syncVariables", () => {
  it("moves the layout children in the same step when a bound gap changes", () => {
    const row = makeNode("row", null, ["a", "b"], {
      isLayout: true,
      flexDirection: "row",
      justifyContent: "flex-start",
      alignItems: "flex-start",
      width: 400,
      height: 100,
      gap: 10,
      bindings: [{ prop: "gap", variableId: "gap" }],
    });
    const a = makeNode("a", "row", [], { x: 0, width: 50, height: 50 });
    const b = makeNode("b", "row", [], { x: 60, width: 50, height: 50 });
    const doc = makeDoc([makePage("page", [row, a, b])], [gapCollection(10)]);
    const changedVariable = {
      ...doc,
      variables: buildVariableIndex([gapCollection(30)]),
    };

    const result = reduceCommand(changedVariable, {
      kind: "syncVariables",
      pageId: "page",
      nodeIds: null,
    });

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    const page = expectDefined(result.doc.pages[0], "first page");
    expect(expectDefined(page.nodes.row, "node row").props.gap).toBe(30);
    expect(expectDefined(page.nodes.b, "node b").props.x).toBe(80);
    expect(result.changed).toEqual(expect.arrayContaining(["row", "b"]));
  });
});
