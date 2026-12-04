import { describe, expect, it, vi } from "vitest";
import {
  CANVAS_PAGE_ID,
  canvasPage,
  documentOf,
  node,
} from "../core/components/test-fixtures";
import { createClipboardStore } from "../core/interaction/clipboard";
import { createEditorCore } from "../core/session";
import { expectDefined } from "../core/test-helpers";
import { createCanvasMenuActions } from "./canvas-menu-actions";

function setup() {
  const core = createEditorCore(
    documentOf([
      canvasPage(CANVAS_PAGE_ID, [
        node("a", null, [], { x: 0, y: 0, width: 100, height: 100 }),
      ]),
    ]),
  );
  const ids = Array.from({ length: 50 }, (_, index) => `new-${index}`).values();
  const written = vi.fn<(token: string) => void>();
  const actions = createCanvasMenuActions(core, {
    createId: () => expectDefined(ids.next().value, "id"),
    isReadOnly: false,
    clipboard: createClipboardStore(),
    writeSystemClipboard: written,
  });
  return { core, actions, written };
}

function pageNodeCount(core: ReturnType<typeof setup>["core"]) {
  const page = core.getSnapshot().doc.pages[0];
  return Object.keys(page?.nodes ?? {}).length;
}

describe("canvas menu clipboard", () => {
  it("cannot paste before anything was copied", () => {
    expect(setup().actions.canPaste()).toBe(false);
  });

  it("copies to the system clipboard and pastes a clone", () => {
    const { core, actions, written } = setup();
    core.select(["a"]);
    actions.copy();
    expect(written).toHaveBeenCalledTimes(1);
    expect(actions.canPaste()).toBe(true);
    actions.paste();
    expect(pageNodeCount(core)).toBe(2);
  });

  it("cut removes the selection and keeps it pasteable", () => {
    const { core, actions, written } = setup();
    core.select(["a"]);
    actions.cut();
    expect(written).toHaveBeenCalledTimes(1);
    expect(pageNodeCount(core)).toBe(0);
    actions.paste();
    expect(pageNodeCount(core)).toBe(1);
  });

  it("copy with an empty selection writes nothing", () => {
    const { actions, written } = setup();
    actions.copy();
    expect(written).not.toHaveBeenCalled();
  });
});
