import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import { applyCommands } from "@/editor/core/batch";
import {
  getNode,
  getPage,
  type DocumentState,
  type PageState,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import { planRotateTo } from "@/editor/core/interaction/transform";
import { transformPoint } from "@/editor/core/matrix";
import { getWorldMatrix } from "@/editor/core/tree";
import type { NodeProps } from "@/editor/core/types";

const PAGE: PageState = {
  id: "page-1",
  status: "loaded",
  name: "Page 1",
  color: "#242424",
  isVisible: true,
  viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
  variableModeId: null,
  role: "canvas",
  rootIds: [],
  nodes: {},
};

const DOC: DocumentState = {
  schemaVersion: 1,
  pages: [PAGE],
  currentPageId: PAGE.id,
  version: 0,
  savedVersion: 0,
  dirty: [],
  variables: EMPTY_VARIABLE_INDEX,
};

function pageWith(
  nodes: readonly (readonly [string, Partial<NodeProps>])[],
): PageState {
  const result = applyCommands(
    DOC,
    nodes.map(([id, props]) => ({
      kind: "createNode",
      pageId: PAGE.id,
      parentId: null,
      index: null,
      node: {
        id,
        kind: "FRAME",
        parentId: null,
        props: { ...DEFAULT_NODE_PROPS, ...props },
        children: [],
      },
    })),
  );
  if (result.kind !== "ok") throw new Error("setup failed");
  const page = getPage(result.doc, PAGE.id);
  if (page === null) throw new Error("missing page");
  return page;
}

function rotated(page: PageState, ids: readonly string[], degrees: number) {
  const result = applyCommands(
    { ...DOC, pages: [page] },
    planRotateTo(page, ids, degrees),
  );
  if (result.kind !== "ok") throw new Error("rotate failed");
  const next = getPage(result.doc, PAGE.id);
  if (next === null) throw new Error("missing page");
  return next;
}

function worldCenter(page: PageState, id: string) {
  const node = getNode(page, id);
  if (node === null) throw new Error("missing node");
  return transformPoint(
    getWorldMatrix(page, id),
    node.props.width / 2,
    node.props.height / 2,
  );
}

describe("planRotateTo", () => {
  it("sets the rotation and keeps the node centered in place", () => {
    const page = pageWith([
      ["a", { x: 100, y: 50, width: 200, height: 100, rotation: 0 }],
    ]);
    const next = rotated(page, ["a"], 90);

    expect(getNode(next, "a")?.props.rotation).toBe(90);
    const before = worldCenter(page, "a");
    const after = worldCenter(next, "a");
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("rotates every selected node to the same angle around its own center", () => {
    const page = pageWith([
      ["a", { x: 0, y: 0, width: 40, height: 40, rotation: 10 }],
      ["b", { x: 300, y: 200, width: 80, height: 20, rotation: -30 }],
    ]);
    const next = rotated(page, ["a", "b"], 45);

    expect(getNode(next, "a")?.props.rotation).toBe(45);
    expect(getNode(next, "b")?.props.rotation).toBe(45);
    expect(worldCenter(next, "b").x).toBeCloseTo(worldCenter(page, "b").x);
    expect(worldCenter(next, "b").y).toBeCloseTo(worldCenter(page, "b").y);
  });

  it("leaves locked nodes untouched", () => {
    const page = pageWith([["a", { isLocked: true, rotation: 0 }]]);

    expect(planRotateTo(page, ["a"], 30)).toEqual([]);
  });

  it("leaves hidden nodes untouched", () => {
    const page = pageWith([["a", { visible: false, rotation: 0 }]]);

    expect(planRotateTo(page, ["a"], 30)).toEqual([]);
  });

  it("does not rotate instances", () => {
    const page = pageWith([
      ["src", { rotation: 0 }],
      ["a", { sourceShapeId: "src", rotation: 0 }],
    ]);

    expect(planRotateTo(page, ["a"], 30)).toEqual([]);
  });
});
