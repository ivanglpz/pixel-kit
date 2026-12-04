import { describe, expect, it } from "vitest";
import {
  CANVAS_PAGE_ID,
  canvasPage,
  documentOf,
  node,
} from "../core/components/test-fixtures";
import { createEditorCore } from "../core/session";
import {
  selectAllSelectedHidden,
  selectAllSelectedLocked,
  selectHasInstanceChildSelected,
  selectSingleSelectedId,
  selectSingleSelectedIsFrame,
} from "./canvas-menu-selectors";

function snapshotWith(selectedIds: readonly string[]) {
  const core = createEditorCore(
    documentOf([
      canvasPage(CANVAS_PAGE_ID, [
        node("a", null, [], { isLocked: true }),
        node("b", null, [], { isLocked: true, visible: false }),
        node("c", null, [], {}, "TEXT"),
      ]),
    ]),
  );
  core.select(selectedIds);
  return core.getSnapshot();
}

describe("canvas menu selectors", () => {
  it("reports locked only when every selected node is locked", () => {
    expect(selectAllSelectedLocked(snapshotWith(["a", "b"]))).toBe(true);
    expect(selectAllSelectedLocked(snapshotWith(["a", "c"]))).toBe(false);
    expect(selectAllSelectedLocked(snapshotWith([]))).toBe(false);
  });

  it("reports hidden only when every selected node is hidden", () => {
    expect(selectAllSelectedHidden(snapshotWith(["b"]))).toBe(true);
    expect(selectAllSelectedHidden(snapshotWith(["a", "b"]))).toBe(false);
  });

  it("detects instance children in the selection", () => {
    expect(selectHasInstanceChildSelected(snapshotWith(["a", "i>x"]))).toBe(
      true,
    );
    expect(selectHasInstanceChildSelected(snapshotWith(["a"]))).toBe(false);
  });

  it("returns the id only for a single selection", () => {
    expect(selectSingleSelectedId(snapshotWith(["a"]))).toBe("a");
    expect(selectSingleSelectedId(snapshotWith(["a", "b"]))).toBeNull();
    expect(selectSingleSelectedId(snapshotWith([]))).toBeNull();
  });

  it("detects a single selected frame", () => {
    expect(selectSingleSelectedIsFrame(snapshotWith(["a"]))).toBe(true);
    expect(selectSingleSelectedIsFrame(snapshotWith(["c"]))).toBe(false);
  });
});
