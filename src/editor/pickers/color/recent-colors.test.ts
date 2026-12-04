import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_COLORS,
  pushRecentColor,
  readRecentColors,
} from "./recent-colors";

describe("recent colors", () => {
  it("puts the newest first and drops duplicates", () => {
    expect(pushRecentColor(["#111111", "#222222"], "#222222")).toEqual([
      "#222222",
      "#111111",
    ]);
  });

  it("keeps at most the limit", () => {
    const full = Array.from(
      { length: MAX_RECENT_COLORS },
      (_, index) => `#00000${index}`,
    );
    const next = pushRecentColor(full, "#ffffff");
    expect(next).toHaveLength(MAX_RECENT_COLORS);
    expect(next[0]).toBe("#ffffff");
  });

  it("reads only valid colors from storage", () => {
    expect(readRecentColors('["#ABC","nope",4,"#112233"]')).toEqual([
      "#aabbcc",
      "#112233",
    ]);
    expect(readRecentColors("{broken")).toEqual([]);
    expect(readRecentColors(null)).toEqual([]);
  });
});
