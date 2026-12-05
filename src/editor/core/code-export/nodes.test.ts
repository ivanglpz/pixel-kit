import { describe, expect, it } from "vitest";
import {
  canvasPage,
  documentOf,
  node,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import { freshComponentIndex } from "@/editor/core/components/index-components";
import type { StoredNode } from "@/editor/core/document";
import { buildScene } from "@/editor/core/scene";
import { nodeMarkup } from "./nodes";

const PAGE_ID = "page";

function sceneOf(nodes: readonly StoredNode[]) {
  const doc = documentOf([canvasPage(PAGE_ID, nodes)]);
  return buildScene(pageOf(doc, PAGE_ID), null, freshComponentIndex(doc));
}

const TREE: readonly StoredNode[] = [
  node("outer", null, ["inner"], { width: 200, height: 100 }),
  node("inner", "outer", [], { x: 12, y: 8, width: 40, height: 20 }),
];

describe("nodeMarkup", () => {
  it("returns null for an id that is not in the scene", () => {
    expect(
      nodeMarkup(sceneOf(TREE), "missing", { kind: "flow", left: 0, top: 0 }),
    ).toBeNull();
  });

  it("places the root in flow and children absolute at their local position", () => {
    const markup = nodeMarkup(sceneOf(TREE), "outer", {
      kind: "flow",
      left: 0,
      top: 0,
    });

    expect(markup?.declarations).toContainEqual(["position", "relative"]);
    expect(markup?.declarations).not.toContainEqual(["left", "0"]);
    expect(markup?.body.kind).toBe("children");
    const child =
      markup?.body.kind === "children" ? markup.body.children[0] : null;
    expect(child?.declarations).toEqual(
      expect.arrayContaining([
        ["position", "absolute"],
        ["left", "12px"],
        ["top", "8px"],
        ["width", "40px"],
        ["height", "20px"],
      ]),
    );
  });
});

describe("nodeMarkup placement", () => {
  it("uses the placement it is given for an absolute root", () => {
    const markup = nodeMarkup(sceneOf(TREE), "outer", {
      kind: "absolute",
      left: 5,
      top: 6,
    });

    expect(markup?.declarations).toEqual(
      expect.arrayContaining([
        ["position", "absolute"],
        ["left", "5px"],
        ["top", "6px"],
      ]),
    );
  });

  it("names each element after its layer", () => {
    const markup = nodeMarkup(sceneOf(TREE), "outer", {
      kind: "flow",
      left: 0,
      top: 0,
    });

    expect(markup?.attributes).toContainEqual(["data-layer", "outer"]);
  });
});
