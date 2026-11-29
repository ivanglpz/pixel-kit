import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import { applyOpsToRows, diffDocuments } from "@/editor/core/ops";
import { documentToRows, type ProjectRows } from "@/editor/core/records";
import type { NodeProps } from "@/editor/core/types";

function stored(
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
    version: 0,
    props: { ...DEFAULT_NODE_PROPS, label: id, ...props },
  };
}

function page(
  id: string,
  name: string,
  nodes: readonly StoredNode[],
): PageState {
  return {
    id,
    status: "loaded",
    name,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    rootIds: nodes
      .filter((node) => node.parentId === null)
      .map((node) => node.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

function doc(pages: readonly PageState[]): DocumentState {
  return {
    schemaVersion: 1,
    pages,
    currentPageId: pages[0].id,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

function sorted(rows: ProjectRows): ProjectRows {
  return {
    pages: [...rows.pages].sort((a, b) => a.pageId.localeCompare(b.pageId)),
    nodes: [...rows.nodes].sort((a, b) => a.nodeId.localeCompare(b.nodeId)),
  };
}

const LOCAL = doc([
  page("home", "Home", [
    stored("card", null, ["title"], { fillColor: "#111111" }),
    stored("title", "card", [], { text: "Local title" }),
  ]),
]);

const REMOTE = doc([
  page("home", "Home (AI)", [
    stored("card", null, ["title", "ai-badge"], { fillColor: "#ff0000" }),
    stored("title", "card", [], { text: "AI title" }),
    stored("ai-badge", "card", [], {}),
    stored("ai-hero", null, [], {}),
  ]),
  page("ai-page", "Pricing", [stored("ai-plan", null, [], {})]),
]);

describe("Keep mine (diffDocuments + applyOpsToRows)", () => {
  it("turns the remote rows into exactly the local rows", () => {
    const ops = diffDocuments(REMOTE, LOCAL);
    const rows = applyOpsToRows(documentToRows(REMOTE), ops);
    expect(sorted(rows)).toEqual(sorted(documentToRows(LOCAL)));
  });

  it("deletes the nodes and pages the AI added", () => {
    const ops = diffDocuments(REMOTE, LOCAL);
    expect(ops).toContainEqual({
      kind: "deleteNode",
      pageId: "home",
      nodeId: "ai-badge",
    });
    expect(ops).toContainEqual({
      kind: "deleteNode",
      pageId: "home",
      nodeId: "ai-hero",
    });
    expect(ops).toContainEqual({ kind: "deletePage", pageId: "ai-page" });
  });
});
