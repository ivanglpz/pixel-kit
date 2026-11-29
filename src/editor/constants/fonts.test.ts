import { describe, expect, it } from "vitest";
import { fontWeightSelect } from "@/editor/constants/fonts";

describe("fontWeightSelect", () => {
  it("keeps the select enabled for mixed weights with one shared option", () => {
    const select = fontWeightSelect(["Press Start 2P"], null);
    expect(select.options.map((option) => option.value)).toEqual(["400"]);
    expect(select.isDisabled).toBe(false);
  });

  it("disables the select when the only weight is already applied", () => {
    expect(fontWeightSelect(["Press Start 2P"], "400").isDisabled).toBe(true);
  });
});
