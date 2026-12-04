import { describe, expect, it } from "vitest";
import {
  CANVAS_PAGE_ID,
  canvasPage,
  documentOf,
  node,
} from "../components/test-fixtures";
import { getCurrentPage } from "../document";
import { createEditorCore } from "../session";
import { expectDefined } from "../test-helpers";
import { createClipboardStore } from "./clipboard";
import { createInputController } from "./controller";

const SIZE = { width: 100, height: 100 };

function setup() {
  const core = createEditorCore(
    documentOf([
      canvasPage(CANVAS_PAGE_ID, [
        node("a", null, [], { x: 0, y: 0, ...SIZE }),
        node("b", null, [], { x: 200, y: 0, ...SIZE }),
        node("c", null, [], { x: 400, y: 0, ...SIZE, isLocked: true }),
      ]),
    ]),
  );
  const ids = Array.from({ length: 50 }, (_, index) => `new-${index}`).values();
  const controller = createInputController(core, {
    createId: () => expectDefined(ids.next().value, "id"),
    defaults: {
      icon: { src: "", width: 24, height: 24, name: "icon" },
    },
    isReadOnly: false,
    clipboard: createClipboardStore(),
  });
  return { core, controller };
}

function at(x: number, y: number) {
  return { point: { x, y }, shiftKey: false, altKey: false };
}

function rootIds(core: ReturnType<typeof setup>["core"]) {
  return getCurrentPage(core.getSnapshot().doc)?.rootIds ?? [];
}

describe("context menu selection", () => {
  it("selects the node under the pointer", () => {
    const { core, controller } = setup();
    controller.contextMenu(at(50, 50));
    expect(core.getSnapshot().selectedIds).toEqual(["a"]);
  });

  it("keeps a multi selection when the pointer is over a selected node", () => {
    const { core, controller } = setup();
    core.select(["a", "b"]);
    controller.contextMenu(at(250, 50));
    expect(core.getSnapshot().selectedIds).toEqual(["a", "b"]);
  });

  it("clears the selection over empty canvas", () => {
    const { core, controller } = setup();
    core.select(["a"]);
    controller.contextMenu(at(1000, 1000));
    expect(core.getSnapshot().selectedIds).toEqual([]);
  });
});

describe("context menu actions", () => {
  it("duplicates the selection and selects the clone", () => {
    const { core, controller } = setup();
    core.select(["a"]);
    controller.duplicate();
    expect(rootIds(core)).toHaveLength(4);
    expect(core.getSnapshot().selectedIds).toEqual(["new-0"]);
  });

  it("brings the selection to the front and back", () => {
    const { core, controller } = setup();
    core.select(["a"]);
    controller.arrange("front");
    expect(rootIds(core)).toEqual(["b", "c", "a"]);
    controller.arrange("back");
    expect(rootIds(core)).toEqual(["a", "b", "c"]);
  });

  it("selects every visible and unlocked root", () => {
    const { core, controller } = setup();
    controller.selectAll();
    expect(core.getSnapshot().selectedIds).toEqual(["a", "b"]);
  });

  it("deletes the selection", () => {
    const { core, controller } = setup();
    core.select(["b"]);
    controller.deleteSelection();
    expect(rootIds(core)).toEqual(["a", "c"]);
  });
});
