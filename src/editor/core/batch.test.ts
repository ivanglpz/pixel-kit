import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import { applyCommands } from "@/editor/core/batch";
import type { DocumentState, PageState } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import type { NodeProps, NodeTree } from "@/editor/core/types";
import { expectDefined } from "@/editor/core/test-helpers";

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

function frame(
  id: string,
  parentId: string | null,
  props: Partial<NodeProps>,
  children: readonly NodeTree[],
): NodeTree {
  return {
    id,
    kind: "FRAME",
    parentId,
    props: { ...DEFAULT_NODE_PROPS, ...props },
    children,
  };
}

describe("applyCommands", () => {
  it("places the children of a layout frame", () => {
    const result = applyCommands(DOC, [
      {
        kind: "createNode",
        pageId: PAGE.id,
        parentId: null,
        index: null,
        node: frame(
          "row",
          null,
          {
            isLayout: true,
            flexDirection: "row",
            justifyContent: "flex-start",
            alignItems: "flex-start",
            gap: 10,
            padding: 20,
            isAllPadding: true,
            paddingTop: 20,
            paddingRight: 20,
            paddingBottom: 20,
            paddingLeft: 20,
            width: 400,
            height: 200,
          },
          [
            frame("a", "row", { width: 50, height: 50 }, []),
            frame("b", "row", { width: 60, height: 50 }, []),
          ],
        ),
      },
    ]);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    const page = expectDefined(result.doc.pages[0], "first page");
    expect(expectDefined(page.nodes.a, "node a").props.x).toBe(20);
    const b = expectDefined(page.nodes.b, "node b");
    expect(b.props.x).toBe(80);
    expect(b.props.y).toBe(20);
  });

  it("reports the index of the rejected command and keeps the doc", () => {
    const result = applyCommands(DOC, [
      {
        kind: "createNode",
        pageId: PAGE.id,
        parentId: null,
        index: null,
        node: frame("a", null, {}, []),
      },
      { kind: "renamePage", pageId: PAGE.id, name: "Home" },
      { kind: "deleteNodes", pageId: "missing-page", nodeIds: ["a"] },
    ]);
    expect(result).toEqual({
      kind: "rejected",
      index: 2,
      reason: "unknown-page",
    });
    expect(expectDefined(DOC.pages[0], "first page").nodes).toEqual({});
  });
});
