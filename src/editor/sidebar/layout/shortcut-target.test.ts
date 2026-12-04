import { describe, expect, it } from "vitest";
import { isIgnoredShortcutTarget } from "./shortcut-target";

function fakeElement(
  tagName: string,
  overrides: Readonly<{ isContentEditable?: boolean; inDialog?: boolean }>,
) {
  return {
    tagName,
    isContentEditable: overrides.isContentEditable ?? false,
    closest: () => (overrides.inDialog === true ? {} : null),
  };
}

describe("isIgnoredShortcutTarget", () => {
  it("ignores text fields and editable content", () => {
    expect(isIgnoredShortcutTarget(fakeElement("INPUT", {}))).toBe(true);
    expect(isIgnoredShortcutTarget(fakeElement("TEXTAREA", {}))).toBe(true);
    expect(isIgnoredShortcutTarget(fakeElement("SELECT", {}))).toBe(true);
    expect(
      isIgnoredShortcutTarget(fakeElement("DIV", { isContentEditable: true })),
    ).toBe(true);
  });

  it("ignores anything inside a dialog or menu", () => {
    expect(
      isIgnoredShortcutTarget(fakeElement("BUTTON", { inDialog: true })),
    ).toBe(true);
  });

  it("lets plain elements and non-elements through", () => {
    expect(isIgnoredShortcutTarget(fakeElement("DIV", {}))).toBe(false);
    expect(isIgnoredShortcutTarget(null)).toBe(false);
    expect(isIgnoredShortcutTarget({})).toBe(false);
  });
});
