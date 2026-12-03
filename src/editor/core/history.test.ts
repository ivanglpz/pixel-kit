import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  MAX_HISTORY_ENTRIES,
  canRedo,
  canUndo,
  createHistory,
  diffPatch,
  recordPatch,
  redo,
  undo,
  type HistoryStep,
  type Patch,
} from "@/editor/core/history";
import { expectDefined } from "@/editor/core/test-helpers";

const PAGE_ID = "page-1";

function frame(id: string, x: number): StoredNode {
  return {
    id,
    kind: "FRAME",
    parentId: null,
    props: { ...DEFAULT_NODE_PROPS, x },
    children: [],
    version: 0,
  };
}

function docWith(nodes: readonly StoredNode[]): DocumentState {
  const page: PageState = {
    id: PAGE_ID,
    status: "loaded",
    name: "Page 1",
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: nodes.map((node) => node.id),
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
  return {
    schemaVersion: 1,
    pages: [page],
    currentPageId: PAGE_ID,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

function pageOf(doc: DocumentState): PageState {
  const page = doc.pages.find((candidate) => candidate.id === PAGE_ID);
  if (page === undefined) throw new Error("page missing");
  return page;
}

function addPatch(before: DocumentState, after: DocumentState): Patch {
  const patch = diffPatch(before, after, PAGE_ID, ["a"]);
  if (patch === null) throw new Error("expected a patch");
  return patch;
}

function stepOf(step: HistoryStep | null): HistoryStep {
  if (step === null) throw new Error("expected a history step");
  return step;
}

const empty = docWith([]);
const withNode = docWith([frame("a", 0)]);

describe("history", () => {
  it("undo removes an added node and redo brings it back", () => {
    const history = recordPatch(createHistory(), addPatch(empty, withNode));

    const undone = stepOf(undo(history, withNode, PAGE_ID));
    expect(pageOf(undone.doc).nodes).not.toHaveProperty("a");
    expect(pageOf(undone.doc).rootIds).toEqual([]);
    expect(canRedo(undone.history, PAGE_ID)).toBe(true);

    const redone = stepOf(redo(undone.history, undone.doc, PAGE_ID));
    expect(expectDefined(pageOf(redone.doc).nodes.a, "node a").props.x).toBe(0);
    expect(pageOf(redone.doc).rootIds).toEqual(["a"]);
  });

  it("restores the previous props of a moved node", () => {
    const moved = docWith([frame("a", 50)]);
    const history = recordPatch(createHistory(), addPatch(withNode, moved));

    const undone = stepOf(undo(history, moved, PAGE_ID));
    expect(expectDefined(pageOf(undone.doc).nodes.a, "node a").props.x).toBe(0);
  });

  it("does not mutate the document or the history it receives", () => {
    const history = recordPatch(createHistory(), addPatch(empty, withNode));
    const snapshot = structuredClone({ history, withNode });

    undo(history, withNode, PAGE_ID);
    expect({ history, withNode }).toEqual(snapshot);
  });

  it("a new change clears redo", () => {
    const history = recordPatch(createHistory(), addPatch(empty, withNode));
    const undone = stepOf(undo(history, withNode, PAGE_ID));

    const next = recordPatch(undone.history, addPatch(empty, withNode));
    expect(canRedo(next, PAGE_ID)).toBe(false);
  });
});

describe("history", () => {
  it("keeps at most MAX_HISTORY_ENTRIES steps", () => {
    const patch = addPatch(empty, withNode);
    const full = Array.from({ length: MAX_HISTORY_ENTRIES + 5 }).reduce(
      (history: ReturnType<typeof createHistory>) =>
        recordPatch(history, patch),
      createHistory(),
    );
    expect(
      expectDefined(full.pages[PAGE_ID], "page history").undo,
    ).toHaveLength(MAX_HISTORY_ENTRIES);
  });

  it("returns null with nothing to undo or redo", () => {
    expect(canUndo(createHistory(), PAGE_ID)).toBe(false);
    expect(undo(createHistory(), empty, PAGE_ID)).toBeNull();
    expect(redo(createHistory(), empty, PAGE_ID)).toBeNull();
  });

  it("diffPatch returns null when the ids are on neither side and the roots match", () => {
    expect(diffPatch(empty, empty, PAGE_ID, ["a"])).toBeNull();
  });
});
