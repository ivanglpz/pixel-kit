import { describe, expect, it } from "vitest";
import { isPlainClick, opensEditableCopy } from "./gallery-open";

const PLAIN = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};

describe("opensEditableCopy", () => {
  it("opens the editable copy for a visitor on desktop", () => {
    expect(
      opensEditableCopy({
        deviceType: "desktop",
        session: "signed-out",
        isPlainClick: true,
      }),
    ).toBe(true);
  });

  it("keeps the public view on mobile, with a session or a modified click", () => {
    expect(
      opensEditableCopy({
        deviceType: "mobile",
        session: "signed-out",
        isPlainClick: true,
      }),
    ).toBe(false);
    expect(
      opensEditableCopy({
        deviceType: "desktop",
        session: "signed-in",
        isPlainClick: true,
      }),
    ).toBe(false);
    expect(
      opensEditableCopy({
        deviceType: "desktop",
        session: "signed-out",
        isPlainClick: false,
      }),
    ).toBe(false);
  });
});

describe("isPlainClick", () => {
  it("is false for a new-tab click or a non-primary button", () => {
    expect(isPlainClick(PLAIN)).toBe(true);
    expect(isPlainClick({ ...PLAIN, metaKey: true })).toBe(false);
    expect(isPlainClick({ ...PLAIN, ctrlKey: true })).toBe(false);
    expect(isPlainClick({ ...PLAIN, shiftKey: true })).toBe(false);
    expect(isPlainClick({ ...PLAIN, altKey: true })).toBe(false);
    expect(isPlainClick({ ...PLAIN, button: 1 })).toBe(false);
  });
});
