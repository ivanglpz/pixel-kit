import { describe, expect, it } from "vitest";
import { reduceCommand } from "@/editor/core/reducer";
import {
  amount,
  color,
  LIGHT_MODE_ID,
  DARK_MODE_ID,
  makeCollection,
  makeDoc,
  makeNode,
  makePage,
  makeVariable,
} from "@/editor/core/variables/test-fixtures";
import { expectDefined } from "@/editor/core/test-helpers";

const LIME = makeVariable("lime", "brand/lime", "color", {
  [LIGHT_MODE_ID]: color("#a3e635"),
  [DARK_MODE_ID]: color("#65a30d"),
});

const GAP = makeVariable("gap", "space/gap", "number", {
  [LIGHT_MODE_ID]: amount(8),
  [DARK_MODE_ID]: amount(8),
});

describe("setProps", () => {
  it("removes the binding of a literal it writes and keeps the others", () => {
    const card = makeNode("card", null, [], {
      fillColor: "#a3e635",
      gap: 8,
      bindings: [
        { prop: "fillColor", variableId: "lime" },
        { prop: "gap", variableId: "gap" },
      ],
    });
    const doc = makeDoc(
      [makePage("page", [card])],
      [makeCollection([LIME, GAP])],
    );

    const result = reduceCommand(doc, {
      kind: "setProps",
      pageId: "page",
      nodeIds: ["card"],
      props: { fillColor: "#000000" },
    });

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    const props = expectDefined(
      expectDefined(result.doc.pages[0], "first page").nodes.card,
      "card",
    ).props;
    expect(props.fillColor).toBe("#000000");
    expect(props.bindings).toEqual([{ prop: "gap", variableId: "gap" }]);
  });
});
