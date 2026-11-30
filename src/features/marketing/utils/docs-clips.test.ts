import { describe, expect, it } from "vitest";
import {
  CLIP_GROUPS,
  CLIPS,
  clipsInGroup,
  differsByPlatform,
  keyLabel,
} from "./docs-clips";

describe("keyLabel", () => {
  it("shows the modifier keys of each platform", () => {
    expect(keyLabel("Mod", "mac")).toEqual({ kind: "key", text: "⌘" });
    expect(keyLabel("Mod", "windows")).toEqual({ kind: "key", text: "Ctrl" });
    expect(keyLabel("Alt", "mac")).toEqual({ kind: "key", text: "⌥" });
    expect(keyLabel("Shift", "windows")).toEqual({
      kind: "key",
      text: "Shift",
    });
  });

  it("keeps letters and digits as they are", () => {
    expect(keyLabel("W", "mac")).toEqual({ kind: "key", text: "W" });
    expect(keyLabel("1", "windows")).toEqual({ kind: "key", text: "1" });
  });

  it("marks pointer inputs so they are translated", () => {
    expect(keyLabel("drag", "mac")).toEqual({ kind: "input", input: "drag" });
    expect(keyLabel("scroll", "windows")).toEqual({
      kind: "input",
      input: "scroll",
    });
  });
});

describe("differsByPlatform", () => {
  it("is false when Mac and Windows press the same keys", () => {
    expect(differsByPlatform([["W"]])).toBe(false);
    expect(differsByPlatform([["drag"]])).toBe(false);
  });

  it("is true when a combo uses a platform modifier", () => {
    expect(differsByPlatform([["Mod", "Z"]])).toBe(true);
    expect(differsByPlatform([["W"], ["Alt", "drag"]])).toBe(true);
  });
});

describe("clips", () => {
  it("has unique ids", () => {
    const ids = CLIPS.map((clip) => clip.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts every clip in a group shown on the page", () => {
    const shown = [...CLIP_GROUPS, "mcp" as const].flatMap((group) =>
      clipsInGroup(group).map((clip) => clip.id),
    );
    expect(shown).toHaveLength(CLIPS.length);
  });
});
