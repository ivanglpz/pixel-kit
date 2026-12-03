import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import type { Viewport } from "@/editor/core/types";
import { carryViewState } from "@/editor/core/view-state";
import { expectDefined } from "@/editor/core/test-helpers";

const DEFAULT_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

const ZOOMED: Viewport = {
  scale: { x: 2, y: 2 },
  position: { x: -300, y: -120 },
};

function stored(id: string): StoredNode {
  return {
    id,
    kind: "FRAME",
    parentId: null,
    children: [],
    version: 0,
    props: { ...DEFAULT_NODE_PROPS, label: id },
  };
}

function page(
  id: string,
  nodeIds: readonly string[],
  viewport: Viewport,
): PageState {
  return {
    id,
    status: "loaded",
    name: id,
    color: "#242424",
    isVisible: true,
    viewport,
    variableModeId: null,
    role: "canvas",
    rootIds: nodeIds,
    nodes: Object.fromEntries(
      nodeIds.map((nodeId) => [nodeId, stored(nodeId)]),
    ),
  };
}

function doc(
  pages: readonly PageState[],
  currentPageId: string,
): DocumentState {
  return {
    schemaVersion: 1,
    pages,
    currentPageId,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

const LOCAL = doc(
  [
    page("home", ["a"], DEFAULT_VIEWPORT),
    page("about", ["kept", "gone"], ZOOMED),
  ],
  "about",
);

describe("carryViewState", () => {
  it("keeps the current page, each viewport and the selection that still exists", () => {
    const next = doc(
      [
        page("home", ["a"], DEFAULT_VIEWPORT),
        page("about", ["kept", "new"], DEFAULT_VIEWPORT),
      ],
      "home",
    );
    const view = carryViewState(
      { doc: LOCAL, selectedIds: ["kept", "gone"] },
      next,
    );
    expect(view.doc.currentPageId).toBe("about");
    const viewAbout = expectDefined(view.doc.pages[1], "about page in view");
    expect(viewAbout.viewport).toBe(ZOOMED);
    expect(viewAbout.nodes).toBe(
      expectDefined(next.pages[1], "about page in next").nodes,
    );
    expect(view.selectedIds).toEqual(["kept"]);
  });

  it("falls back to the new doc's page when the current one is gone", () => {
    const next = doc([page("home", ["a"], DEFAULT_VIEWPORT)], "home");
    const view = carryViewState({ doc: LOCAL, selectedIds: ["kept"] }, next);
    expect(view.doc.currentPageId).toBe("home");
    expect(view.selectedIds).toEqual([]);
  });
});
