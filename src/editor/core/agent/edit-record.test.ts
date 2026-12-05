import { describe, expect, it } from "vitest";
import {
  MAX_AGENT_EDIT_IDS,
  buildAgentEdit,
  parseAgentEditUndo,
  topmostMarkIds,
  undoPatchFor,
} from "@/editor/core/agent/edit-record";
import { getPage } from "@/editor/core/document";
import type { ProjectOp } from "@/editor/core/ops";
import { toNodeRow, toPageRow } from "@/editor/core/records";
import { createEditorCore } from "@/editor/core/session";
import { expectPresent } from "@/editor/core/test-helpers";
import {
  makeDoc,
  makeNode,
  makePage,
} from "@/editor/core/variables/test-fixtures";

const PAGE_ID = "page";

function savedDoc() {
  return makeDoc(
    [
      makePage(PAGE_ID, [
        makeNode("card", null, ["title"], { fillColor: "#111111" }),
        makeNode("title", "card", [], { text: "Hello" }, "TEXT"),
      ]),
    ],
    [],
  );
}

function upsert(id: string, parentId: string | null, fill: string): ProjectOp {
  return {
    kind: "upsertNode",
    node: toNodeRow(PAGE_ID, makeNode(id, parentId, [], { fillColor: fill })),
  };
}

function repaintAndAdd(): readonly ProjectOp[] {
  return [upsert("card", null, "#ff0000"), upsert("banner", null, "#00ff00")];
}

describe("buildAgentEdit", () => {
  it("records the upserted ids and the previous state of every touched node", () => {
    const capture = buildAgentEdit(savedDoc(), repaintAndAdd());
    expect(capture.pageId).toBe(PAGE_ID);
    expect(capture.changedIds).toEqual(["card", "banner"]);
    const undo = expectPresent(capture.undo, "undo");
    expect(undo.rootIdsBefore).toEqual(["card"]);
    expect(undo.nodes.map((entry) => entry.id)).toEqual(["card", "banner"]);
    expect(undo.nodes[0]?.row?.props.fillColor).toBe("#111111");
    expect(undo.nodes[1]?.row).toBeNull();
  });

  it("caps the marked ids", () => {
    const ops = Array.from({ length: MAX_AGENT_EDIT_IDS + 5 }, (_, index) =>
      upsert(`n${index}`, null, "#123456"),
    );
    expect(buildAgentEdit(savedDoc(), ops).changedIds).toHaveLength(
      MAX_AGENT_EDIT_IDS,
    );
  });

  it("offers no undo when the call touched several pages", () => {
    const otherPage = toPageRow(makePage("other", []), 1);
    const capture = buildAgentEdit(savedDoc(), [
      upsert("card", null, "#ff0000"),
      { kind: "upsertPage", page: otherPage },
    ]);
    expect(capture.pageId).toBeNull();
    expect(capture.undo).toBeNull();
  });

  it("offers no undo when the call creates or deletes a page", () => {
    const created = buildAgentEdit(savedDoc(), [
      { kind: "upsertPage", page: toPageRow(makePage(PAGE_ID, []), 0) },
      { kind: "upsertPage", page: toPageRow(makePage("fresh", []), 1) },
    ]);
    const deleted = buildAgentEdit(savedDoc(), [
      { kind: "deletePage", pageId: PAGE_ID },
    ]);
    expect(created.undo).toBeNull();
    expect(deleted.undo).toBeNull();
  });
});

describe("parseAgentEditUndo", () => {
  it("round-trips a stored undo and rejects malformed ones", () => {
    const undo = expectPresent(
      buildAgentEdit(savedDoc(), repaintAndAdd()).undo,
      "undo",
    );
    const stored: unknown = JSON.parse(JSON.stringify(undo));
    expect(parseAgentEditUndo(stored)).toEqual(undo);
    expect(parseAgentEditUndo(null)).toBeNull();
    expect(parseAgentEditUndo({ ...undo, nodes: [{ id: "x", row: 5 }] })).toBe(
      null,
    );
    expect(parseAgentEditUndo({ ...undo, rootIdsBefore: [1] })).toBeNull();
  });
});

function agentResultDoc() {
  return makeDoc(
    [
      makePage(PAGE_ID, [
        makeNode("card", null, ["title"], { fillColor: "#ff0000" }),
        makeNode("title", "card", [], { text: "Hello" }, "TEXT"),
        makeNode("banner", null, [], { fillColor: "#00ff00" }),
      ]),
    ],
    [],
  );
}

function pageIn(core: ReturnType<typeof createEditorCore>) {
  return expectPresent(getPage(core.getSnapshot().doc, PAGE_ID), "page");
}

describe("undoPatchFor", () => {
  it("reverts the last agent call in one history step", () => {
    const undo = expectPresent(
      buildAgentEdit(savedDoc(), repaintAndAdd()).undo,
      "undo",
    );
    const core = createEditorCore(agentResultDoc());
    const patch = expectPresent(undoPatchFor(pageIn(core), undo), "patch");

    expect(core.applyPatch(patch).kind).toBe("ok");

    const after = pageIn(core);
    expect(after.nodes.card?.props.fillColor).toBe("#111111");
    expect(after.nodes.banner).toBeUndefined();
    expect(after.rootIds).toEqual(["card"]);
    expect(core.hasUnsavedChanges()).toBe(true);
  });

  it("can be undone by the user as a single step", () => {
    const undo = expectPresent(
      buildAgentEdit(savedDoc(), repaintAndAdd()).undo,
      "undo",
    );
    const core = createEditorCore(agentResultDoc());
    core.applyPatch(expectPresent(undoPatchFor(pageIn(core), undo), "patch"));

    core.undo();

    const restored = pageIn(core);
    expect(restored.nodes.banner).toBeDefined();
    expect(restored.nodes.card?.props.fillColor).toBe("#ff0000");
  });

  it("refuses a patch for another page", () => {
    const undo = expectPresent(
      buildAgentEdit(savedDoc(), repaintAndAdd()).undo,
      "undo",
    );
    expect(undoPatchFor(makePage("other", []), undo)).toBeNull();
  });
});

describe("topmostMarkIds", () => {
  it("keeps the outermost changed layers and drops missing or nested ones", () => {
    const page = expectPresent(getPage(savedDoc(), PAGE_ID), "page");
    expect(topmostMarkIds(page, ["title", "card", "gone", "card"])).toEqual([
      "card",
    ]);
    expect(topmostMarkIds(page, ["title"])).toEqual(["title"]);
  });
});
