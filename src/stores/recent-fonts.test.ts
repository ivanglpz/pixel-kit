import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_FONTS,
  pushRecentFont,
  readRecentFonts,
} from "@/stores/recent-fonts";

describe("pushRecentFont", () => {
  it("puts the latest family first without duplicating it", () => {
    expect(pushRecentFont(["Inter", "Fredoka"], "Fredoka")).toEqual([
      "Fredoka",
      "Inter",
    ]);
  });

  it("keeps at most the limit", () => {
    const full = Array.from(
      { length: MAX_RECENT_FONTS },
      (_, index) => `Font ${index}`,
    );
    expect(pushRecentFont(full, "Nunito")).toHaveLength(MAX_RECENT_FONTS);
  });
});

describe("readRecentFonts", () => {
  it("drops values that are not family names", () => {
    expect(readRecentFonts(JSON.stringify(["Inter", 3, "", null]))).toEqual([
      "Inter",
    ]);
  });

  it("returns an empty list for invalid JSON", () => {
    expect(readRecentFonts("{")).toEqual([]);
  });
});
