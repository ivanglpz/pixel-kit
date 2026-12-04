import { describe, expect, it } from "vitest";
import {
  EXPANDED_LAYOUT,
  applyShortcut,
  parseSidebarLayout,
  resolveGridColumns,
  resolveSidebarShortcut,
  serializeSidebarLayout,
  hasExpandedSide,
  toggleBoth,
  toggleSide,
  type SidebarShortcutInput,
} from "./sidebar-layout";

const COMPACT_LEFT = { left: "compact", right: "expanded" } as const;
const COMPACT_BOTH = { left: "compact", right: "compact" } as const;

function press(overrides: Partial<SidebarShortcutInput>) {
  return resolveSidebarShortcut({
    code: "Digit1",
    isModifier: true,
    altKey: true,
    shiftKey: false,
    ...overrides,
  });
}

describe("parseSidebarLayout", () => {
  it("returns expanded when nothing is stored", () => {
    expect(parseSidebarLayout(null)).toEqual(EXPANDED_LAYOUT);
  });

  it("restores what was serialized", () => {
    const raw = serializeSidebarLayout(COMPACT_LEFT);
    expect(parseSidebarLayout(raw)).toEqual(COMPACT_LEFT);
  });

  it("falls back to expanded on corrupt or unknown values", () => {
    expect(parseSidebarLayout("{nope")).toEqual(EXPANDED_LAYOUT);
    expect(parseSidebarLayout("42")).toEqual(EXPANDED_LAYOUT);
    expect(parseSidebarLayout('{"left":"hidden","right":3}')).toEqual(
      EXPANDED_LAYOUT,
    );
  });
});

describe("toggles", () => {
  it("toggles one side without touching the other", () => {
    expect(toggleSide(EXPANDED_LAYOUT, "left")).toEqual(COMPACT_LEFT);
    expect(toggleSide(COMPACT_LEFT, "left")).toEqual(EXPANDED_LAYOUT);
  });

  it("compacts both when any is expanded and expands both otherwise", () => {
    expect(toggleBoth(COMPACT_LEFT)).toEqual(COMPACT_BOTH);
    expect(toggleBoth(COMPACT_BOTH)).toEqual(EXPANDED_LAYOUT);
  });
});

describe("hasExpandedSide", () => {
  it("is true while any side is expanded", () => {
    expect(hasExpandedSide(EXPANDED_LAYOUT)).toBe(true);
    expect(hasExpandedSide(COMPACT_LEFT)).toBe(true);
    expect(hasExpandedSide(COMPACT_BOTH)).toBe(false);
  });
});

describe("resolveSidebarShortcut", () => {
  it("maps Mod+Alt+1, Mod+Alt+2 and Mod+Backslash", () => {
    expect(press({})).toEqual({ kind: "toggle", side: "left" });
    expect(press({ code: "Digit2" })).toEqual({
      kind: "toggle",
      side: "right",
    });
    expect(press({ code: "Backslash", altKey: false })).toEqual({
      kind: "toggle-both",
    });
  });

  it("ignores keys without the modifier, with shift or unrelated", () => {
    expect(press({ isModifier: false })).toBeNull();
    expect(press({ shiftKey: true })).toBeNull();
    expect(press({ code: "KeyK" })).toBeNull();
    expect(press({ code: "Digit1", altKey: false })).toBeNull();
  });

  it("applies the resolved shortcut to the layout", () => {
    const shortcut = press({ code: "Digit2" });
    if (shortcut === null) throw new Error("expected a shortcut");
    expect(applyShortcut(EXPANDED_LAYOUT, shortcut).right).toBe("compact");
  });
});

describe("resolveGridColumns", () => {
  it("narrows only the compact columns", () => {
    expect(resolveGridColumns(EXPANDED_LAYOUT)).toContain("240px");
    expect(resolveGridColumns(COMPACT_LEFT)).toContain("[48px_");
    expect(resolveGridColumns(COMPACT_LEFT)).toContain("256px");
    expect(resolveGridColumns(COMPACT_BOTH)).toBe(
      "grid-cols-[48px_40px_minmax(0,1fr)_48px]",
    );
  });
});
