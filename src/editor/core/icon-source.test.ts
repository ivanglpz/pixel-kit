import { describe, expect, it } from "vitest";
import { recolorIconSource } from "@/editor/core/icon-source";

const PREFIX = "data:image/svg+xml;charset=utf-8,";

const SVG = {
  Encode: (svg: string) => PREFIX + encodeURIComponent(svg),
  Decode: (source: string) => decodeURIComponent(source.slice(PREFIX.length)),
};

describe("recolorIconSource", () => {
  it("[B1] tints a glyph drawn with fill currentColor", () => {
    const source = SVG.Encode(
      '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M0 0h24v24H0z"/></svg>',
    );
    const svg = SVG.Decode(recolorIconSource(source, "#ff0000", 1));
    expect(svg).toContain('fill="#ff0000"');
    expect(svg).not.toContain("currentColor");
  });

  it("[B1] tints a glyph drawn with stroke currentColor", () => {
    const source = SVG.Encode(
      '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M0 0h24"/></svg>',
    );
    const svg = SVG.Decode(recolorIconSource(source, "#00ff00", 3));
    expect(svg).toContain('stroke="#00ff00"');
    expect(svg).toContain('stroke-width="3"');
    expect(svg).toContain('fill="none"');
  });
});
