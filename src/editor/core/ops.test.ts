import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  BUTTON_ID,
  buttonNodes,
  canvasPage,
  documentOf,
  instance,
  LABEL_ID,
  LIBRARY_PAGE_ID,
  libraryPage,
} from "@/editor/core/components/test-fixtures";
import { applyOpsToRows, diffDocuments } from "@/editor/core/ops";
import { createEditorCore } from "@/editor/core/session";
import { documentToRows, type ProjectRows } from "@/editor/core/records";
import type { NodeProps } from "@/editor/core/types";
import { expectDefined } from "@/editor/core/test-helpers";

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
    role: "canvas",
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
    currentPageId: expectDefined(pages[0], "first page").id,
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

describe("diffDocuments with component instances", () => {
  it("editing a component with 50 instances in 10 pages only upserts the component rows", () => {
    const pages = Array.from({ length: 10 }, (_, pageIndex) =>
      canvasPage(
        `canvas-${pageIndex}`,
        Array.from({ length: 5 }, (_, slot) =>
          instance(`instance-${pageIndex}-${slot}`, null, BUTTON_ID, [], {
            x: slot * 150,
          }),
        ),
      ),
    );
    const saved = documentOf([libraryPage(buttonNodes("Buy")), ...pages]);
    const core = createEditorCore(saved);

    core.dispatch({
      kind: "setProps",
      pageId: LIBRARY_PAGE_ID,
      nodeIds: [LABEL_ID],
      props: { text: "Buy now" },
    });

    const ops = diffDocuments(saved, core.getSnapshot().doc);
    expect(
      ops.map((op) => (op.kind === "upsertNode" ? op.node.nodeId : op.kind)),
    ).toEqual([LABEL_ID]);
  });
});
