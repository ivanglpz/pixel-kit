import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import { planAgentEdit } from "@/editor/core/agent/plan-edit";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";

function stored(
  id: string,
  parentId: string | null,
  children: readonly string[],
): StoredNode {
  return {
    id,
    kind: "FRAME",
    parentId,
    children,
    version: 0,
    props: { ...DEFAULT_NODE_PROPS, label: id },
  };
}

function page(id: string, nodes: readonly StoredNode[]): PageState {
  return {
    id,
    status: "loaded",
    name: id,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: nodes
      .filter((node) => node.parentId === null)
      .map((node) => node.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

const SAVED: DocumentState = {
  schemaVersion: 1,
  pages: [
    page("home", [
      stored("card", null, ["title", "body"]),
      stored("title", "card", []),
      stored("body", "card", []),
    ]),
    page("about", []),
  ],
  currentPageId: "home",
  version: 0,
  savedVersion: 0,
  dirty: [],
  variables: EMPTY_VARIABLE_INDEX,
};

describe("planAgentEdit", () => {
  it("creating a root node upserts the node and the page with its rootIds", () => {
    const plan = planAgentEdit(SAVED, [
      {
        kind: "createNode",
        pageId: "about",
        parentId: null,
        index: null,
        node: {
          id: "hero",
          kind: "FRAME",
          parentId: null,
          props: DEFAULT_NODE_PROPS,
          children: [],
        },
      },
    ]);
    expect(plan.kind).toBe("planned");
    if (plan.kind !== "planned") return;
    expect(plan.ops).toContainEqual(
      expect.objectContaining({
        kind: "upsertNode",
        node: expect.objectContaining({ pageId: "about", nodeId: "hero" }),
      }),
    );
    expect(plan.ops).toContainEqual(
      expect.objectContaining({
        kind: "upsertPage",
        page: expect.objectContaining({ pageId: "about", rootIds: ["hero"] }),
      }),
    );
  });
});

describe("planAgentEdit", () => {
  it("deleting a frame deletes its whole subtree", () => {
    const plan = planAgentEdit(SAVED, [
      { kind: "deleteNodes", pageId: "home", nodeIds: ["card"] },
    ]);
    expect(plan.kind).toBe("planned");
    if (plan.kind !== "planned") return;
    const deleted = plan.ops.flatMap((op) =>
      op.kind === "deleteNode" ? [op.nodeId] : [],
    );
    expect([...deleted].sort()).toEqual(["body", "card", "title"]);
  });

  it("keeps the saved currentPageId", () => {
    const plan = planAgentEdit(SAVED, [
      { kind: "addPage", pageId: "pricing", name: "Pricing", color: "#242424" },
    ]);
    expect(plan.kind).toBe("planned");
    if (plan.kind !== "planned") return;
    expect(plan.currentPageId).toBe("home");
    expect(plan.doc.currentPageId).toBe("home");
  });
});
