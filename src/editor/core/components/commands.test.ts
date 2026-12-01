import { describe, expect, it } from "vitest";
import { instanceChildId } from "@/editor/core/components/address";
import {
  BUTTON_ID,
  buttonDocument,
  buttonNodes,
  CANVAS_PAGE_ID,
  canvasPage,
  component,
  documentOf,
  instance,
  INSTANCE_ID,
  LABEL_ID,
  LIBRARY_PAGE_ID,
  libraryPage,
  nodeOf,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import type { PageState } from "@/editor/core/document";
import { freshComponentIndex } from "@/editor/core/components/index-components";
import { resolveInstance } from "@/editor/core/components/resolve-instance";
import { reduceCommand } from "@/editor/core/reducer";
import { buildScene } from "@/editor/core/scene";
import { createEditorCore } from "@/editor/core/session";

const LABEL_VIRTUAL_ID = instanceChildId(INSTANCE_ID, LABEL_ID);

describe("reduceCommand(detachInstance)", () => {
  it("materializes with new ids, applies the overrides, keeps nested instances and undo restores the instance", () => {
    const doc = documentOf([
      libraryPage([
        ...buttonNodes("Buy"),
        component("card", null, ["card-button"], { width: 200, height: 100 }),
        instance("card-button", "card", BUTTON_ID, []),
      ]),
      canvasPage(CANVAS_PAGE_ID, [
        instance(INSTANCE_ID, null, "card", [
          { path: "card-button>label", prop: "text", value: "Pay" },
        ]),
      ]),
    ]);
    const core = createEditorCore(doc);
    const nestedVirtualId = instanceChildId(INSTANCE_ID, "card-button");

    const result = core.dispatch({
      kind: "detachInstance",
      pageId: CANVAS_PAGE_ID,
      instanceId: INSTANCE_ID,
      idMap: { [nestedVirtualId]: "detached-button" },
    });

    expect(result.kind).toBe("ok");
    const detached = pageOf(core.getSnapshot().doc, CANVAS_PAGE_ID);
    const root = nodeOf(detached, INSTANCE_ID);
    expect(root.kind).toBe("FRAME");
    expect(root.props.instance).toBeNull();
    expect(root.children).toEqual(["detached-button"]);
    const nested = nodeOf(detached, "detached-button");
    expect(nested.kind).toBe("INSTANCE");
    expect(nested.props.instance).toEqual({
      componentId: BUTTON_ID,
      overrides: [{ path: "label", prop: "text", value: "Pay" }],
    });

    expect(core.undo().kind).toBe("ok");
    const restored = pageOf(core.getSnapshot().doc, CANVAS_PAGE_ID);
    expect(nodeOf(restored, INSTANCE_ID).kind).toBe("INSTANCE");
    expect(Object.hasOwn(restored.nodes, "detached-button")).toBe(false);
  });
});

describe("reduceCommand(deleteNodes) on a component with instances", () => {
  it("leaves a hidden deleted tombstone, keeps instances resolving and restoreComponent brings it back", () => {
    const doc = buttonDocument([]);

    const deleted = reduceCommand(doc, {
      kind: "deleteNodes",
      pageId: LIBRARY_PAGE_ID,
      nodeIds: [BUTTON_ID],
    });

    expect(deleted.kind).toBe("ok");
    if (deleted.kind !== "ok") return;
    const library = pageOf(deleted.doc, LIBRARY_PAGE_ID);
    expect(nodeOf(library, BUTTON_ID).props.component).toEqual({
      kind: "component",
      status: "deleted",
      variant: [],
    });
    const index = freshComponentIndex(deleted.doc);
    expect(
      Object.hasOwn(buildScene(library, null, index).nodes, BUTTON_ID),
    ).toBe(false);
    const canvas = pageOf(deleted.doc, CANVAS_PAGE_ID);
    expect(
      resolveInstance(index, canvas, nodeOf(canvas, INSTANCE_ID)).status,
    ).toBe("ok");

    const restored = reduceCommand(deleted.doc, {
      kind: "restoreComponent",
      pageId: LIBRARY_PAGE_ID,
      componentId: BUTTON_ID,
    });

    expect(restored.kind).toBe("ok");
    if (restored.kind !== "ok") return;
    expect(
      nodeOf(pageOf(restored.doc, LIBRARY_PAGE_ID), BUTTON_ID).props.component,
    ).toEqual({ kind: "component", status: "active", variant: [] });
  });
});

describe("reduceCommand(deleteNodes) with pending pages", () => {
  it("keeps a tombstone when instances may live on pages that are not loaded yet", () => {
    const pending: PageState = {
      ...canvasPage("pending-page", []),
      status: "pending",
    };
    const doc = documentOf([
      libraryPage(buttonNodes("Buy")),
      pending,
      canvasPage(CANVAS_PAGE_ID, []),
    ]);

    const deleted = reduceCommand(doc, {
      kind: "deleteNodes",
      pageId: LIBRARY_PAGE_ID,
      nodeIds: [BUTTON_ID],
    });

    expect(deleted.kind).toBe("ok");
    if (deleted.kind !== "ok") return;
    expect(
      nodeOf(pageOf(deleted.doc, LIBRARY_PAGE_ID), BUTTON_ID).props.component,
    ).toEqual({ kind: "component", status: "deleted", variant: [] });
  });
});

describe("reduceCommand guards", () => {
  it("rejects structural edits on layers inside an instance", () => {
    expect(
      reduceCommand(buttonDocument([]), {
        kind: "deleteNodes",
        pageId: CANVAS_PAGE_ID,
        nodeIds: [LABEL_VIRTUAL_ID],
      }),
    ).toEqual({ kind: "rejected", reason: "instance-child-locked" });
  });

  it("only turns a plain FRAME into a component", () => {
    expect(
      reduceCommand(buttonDocument([]), {
        kind: "makeComponent",
        pageId: LIBRARY_PAGE_ID,
        nodeId: LABEL_ID,
      }),
    ).toEqual({ kind: "rejected", reason: "not-a-frame" });
  });

  it("rejects an override on a layer the component doesn't have", () => {
    expect(
      reduceCommand(buttonDocument([]), {
        kind: "setOverrides",
        pageId: CANVAS_PAGE_ID,
        instanceId: INSTANCE_ID,
        set: [{ path: "missing", prop: "text", value: "Pay" }],
        clear: [],
      }),
    ).toEqual({ kind: "rejected", reason: "unknown-node" });
  });
});
