import { describe, expect, it } from "vitest";
import { MOD_KEY, EDITOR_SHORTCUTS } from "./shortcuts";

function combosOf(id: string) {
  return EDITOR_SHORTCUTS.find((shortcut) => shortcut.id === id)?.combos;
}

describe("EDITOR_SHORTCUTS", () => {
  it("has unique ids", () => {
    const ids = EDITOR_SHORTCUTS.map((shortcut) => shortcut.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lists the sidebar toggles in the View group", () => {
    expect(combosOf("toggleLeftSidebar")).toEqual([[MOD_KEY, "Alt", "1"]]);
    expect(combosOf("toggleRightSidebar")).toEqual([[MOD_KEY, "Alt", "2"]]);
    expect(combosOf("toggleSidebars")).toEqual([[MOD_KEY, "\\"]]);
  });
});
