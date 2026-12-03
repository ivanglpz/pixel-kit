import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/core/components/address";
import {
  EMPTY_VARIABLE_INDEX,
  type PageState,
  type StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  MAX_TREE_TEXT_LENGTH,
  toCompactTree,
} from "@/editor/core/agent/compact-tree";
import { freshComponentIndex } from "@/editor/core/components/index-components";
import {
  buttonDocument,
  CANVAS_PAGE_ID,
  INSTANCE_ID,
  LABEL_ID,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import type { NodeProps } from "@/editor/core/types";

function frame(
  id: string,
  parentId: string | null,
  children: readonly string[],
  props: Partial<NodeProps>,
): StoredNode {
  return {
    id,
    kind: "FRAME",
    parentId,
    children,
    version: 1,
    props: { ...DEFAULT_NODE_PROPS, label: id, ...props },
  };
}

const NODES = [
  frame("root", null, ["card", "footer"], { width: 400, height: 300 }),
  frame("card", "root", ["title"], { fillColor: "#111111", x: 10, y: 20 }),
  frame("title", "card", [], {}),
  frame("footer", "root", [], { isLayout: true, gap: 8 }),
];

const UNLIMITED_CHARS = 1_000_000;

const UNLIMITED = { depth: null, maxNodes: 100, maxChars: UNLIMITED_CHARS };

const PAGE: PageState = {
  id: "page",
  status: "loaded",
  name: "Page 1",
  color: "#242424",
  isVisible: true,
  viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
  variableModeId: null,
  role: "canvas",
  rootIds: ["root"],
  nodes: Object.fromEntries(NODES.map((node) => [node.id, node])),
};

const NO_INSTANCES = {
  index: freshComponentIndex({
    schemaVersion: 1,
    pages: [PAGE],
    currentPageId: PAGE.id,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  }),
  expand: false,
};

describe("toCompactTree", () => {
  it("lists only the props that differ from the default", () => {
    const tree = toCompactTree(
      PAGE,
      null,
      {
        depth: null,
        maxNodes: 100,
        maxChars: UNLIMITED_CHARS,
      },
      EMPTY_VARIABLE_INDEX,
      NO_INSTANCES,
    );
    expect(tree?.props).toEqual([
      { id: "card", prop: "fillColor", value: "#111111", var: null },
      { id: "footer", prop: "isLayout", value: true, var: null },
      { id: "footer", prop: "gap", value: 8, var: null },
    ]);
    expect(tree?.nodes.find((node) => node.id === "card")).toEqual({
      id: "card",
      parent: "root",
      kind: "FRAME",
      name: "card",
      x: 10,
      y: 20,
      w: 100,
      h: 100,
      childCount: null,
      component: null,
      variant: null,
      overrides: null,
    });
    expect(tree?.cutBy).toBeNull();
  });
});

describe("toCompactTree", () => {
  it("cuts the tree at depth and marks the cut nodes with childCount", () => {
    const tree = toCompactTree(
      PAGE,
      null,
      {
        depth: 2,
        maxNodes: 100,
        maxChars: UNLIMITED_CHARS,
      },
      EMPTY_VARIABLE_INDEX,
      NO_INSTANCES,
    );
    expect(tree?.nodes.map((node) => [node.id, node.childCount])).toEqual([
      ["root", null],
      ["card", 1],
      ["footer", null],
    ]);
    expect(tree?.cutBy).toBeNull();
  });

  it("marks the tree as truncated past maxNodes", () => {
    const tree = toCompactTree(
      PAGE,
      null,
      {
        depth: null,
        maxNodes: 2,
        maxChars: UNLIMITED_CHARS,
      },
      EMPTY_VARIABLE_INDEX,
      NO_INSTANCES,
    );
    expect(tree?.nodes.map((node) => node.id)).toEqual(["root", "card"]);
    expect(tree?.cutBy).toBe("maxNodes");
  });
});

describe("toCompactTree", () => {
  it("cuts the tree when the rows pass the character budget", () => {
    const tree = toCompactTree(
      PAGE,
      null,
      {
        depth: null,
        maxNodes: 100,
        maxChars: 200,
      },
      EMPTY_VARIABLE_INDEX,
      NO_INSTANCES,
    );
    expect(tree?.nodes.length).toBeLessThan(NODES.length);
    expect(tree?.nodes.length).toBeGreaterThan(0);
    expect(tree?.cutBy).toBe("maxChars");
  });
});

describe("toCompactTree", () => {
  it("shortens long text and marks the cut", () => {
    const longText = "a".repeat(MAX_TREE_TEXT_LENGTH + 50);
    const page: PageState = {
      ...PAGE,
      rootIds: ["copy"],
      nodes: { copy: frame("copy", null, [], { text: longText }) },
    };
    const tree = toCompactTree(
      page,
      null,
      {
        depth: null,
        maxNodes: 100,
        maxChars: UNLIMITED_CHARS,
      },
      EMPTY_VARIABLE_INDEX,
      NO_INSTANCES,
    );
    expect(tree?.props).toEqual([
      {
        id: "copy",
        prop: "text",
        value: `${"a".repeat(MAX_TREE_TEXT_LENGTH)}…`,
        var: null,
      },
    ]);
  });
});

describe("toCompactTree", () => {
  it("returns null for an unknown root", () => {
    expect(
      toCompactTree(
        PAGE,
        "missing",
        {
          depth: null,
          maxNodes: 100,
          maxChars: UNLIMITED_CHARS,
        },
        EMPTY_VARIABLE_INDEX,
        NO_INSTANCES,
      ),
    ).toBeNull();
  });
});

describe("toCompactTree with instances", () => {
  const doc = buttonDocument([{ path: LABEL_ID, prop: "text", value: "Pay" }]);
  const page = pageOf(doc, CANVAS_PAGE_ID);
  const index = freshComponentIndex(doc);

  it("shows an INSTANCE row with the component name and its overrides", () => {
    const tree = toCompactTree(page, null, UNLIMITED, EMPTY_VARIABLE_INDEX, {
      index,
      expand: false,
    });
    expect(tree?.nodes).toEqual([
      expect.objectContaining({
        id: INSTANCE_ID,
        kind: "INSTANCE",
        component: "button",
        variant: null,
        overrides: `${LABEL_ID}:text`,
        childCount: null,
      }),
    ]);
  });

  it("lists the virtual children with instance>child ids when expandInstances is on", () => {
    const tree = toCompactTree(page, null, UNLIMITED, EMPTY_VARIABLE_INDEX, {
      index,
      expand: true,
    });
    const childId = instanceChildId(INSTANCE_ID, LABEL_ID);
    expect(tree?.nodes.map((node) => [node.id, node.parent])).toEqual([
      [INSTANCE_ID, null],
      [childId, INSTANCE_ID],
    ]);
    expect(tree?.props).toContainEqual({
      id: childId,
      prop: "text",
      value: "Pay",
      var: null,
    });
  });
});
