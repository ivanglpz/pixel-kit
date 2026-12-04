import { describe, expect, it } from "vitest";
import {
  CANVAS_PAGE_ID,
  canvasPage,
  documentOf,
  node,
  pageOf,
} from "../components/test-fixtures";
import { expectDefined } from "../test-helpers";
import { planArrange, planDuplicate, selectableRootIds } from "./canvas-menu";

function buildPage() {
  return pageOf(
    documentOf([
      canvasPage(CANVAS_PAGE_ID, [
        node("a", null, [], {}),
        node("b", null, ["b1"], {}),
        node("b1", "b", [], {}),
        node("c", null, [], { isLocked: true }),
        node("d", null, [], { visible: false }),
      ]),
    ]),
    CANVAS_PAGE_ID,
  );
}

function sequence() {
  const ids = Array.from({ length: 50 }, (_, index) => `new-${index}`).values();
  return () => expectDefined(ids.next().value, "id");
}

describe("planDuplicate", () => {
  it("clones only top-level nodes and returns the new ids", () => {
    const plan = planDuplicate(buildPage(), ["b", "b1", "a"], sequence());
    expect(plan.resultIds).toHaveLength(2);
    expect(plan.commands).toHaveLength(1);
    expect(plan.commands[0]).toMatchObject({
      kind: "duplicate",
      nodeIds: ["b", "a"],
    });
  });

  it("does nothing for an empty selection", () => {
    expect(planDuplicate(buildPage(), [], sequence()).commands).toEqual([]);
  });
});

describe("planArrange", () => {
  it("sends nodes to the end of their siblings keeping their order", () => {
    const commands = planArrange(buildPage(), ["b", "a"], "front");
    expect(commands).toEqual([
      { kind: "reorder", pageId: CANVAS_PAGE_ID, nodeId: "a", index: 4 },
      { kind: "reorder", pageId: CANVAS_PAGE_ID, nodeId: "b", index: 4 },
    ]);
  });

  it("sends nodes to the start keeping their order", () => {
    const commands = planArrange(buildPage(), ["a", "b"], "back");
    expect(commands).toEqual([
      { kind: "reorder", pageId: CANVAS_PAGE_ID, nodeId: "b", index: 0 },
      { kind: "reorder", pageId: CANVAS_PAGE_ID, nodeId: "a", index: 0 },
    ]);
  });
});

describe("selectableRootIds", () => {
  it("skips locked and hidden roots", () => {
    expect(selectableRootIds(buildPage())).toEqual(["a", "b"]);
  });
});
