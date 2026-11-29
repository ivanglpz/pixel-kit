import { describe, expect, it } from "vitest";
import {
  buildIconifySvg,
  readIconifySet,
} from "@/editor/icon-catalogs/providers/iconify-json";

const FIXTURE = readIconifySet({
  prefix: "test",
  width: 24,
  height: 24,
  icons: {
    square: { body: '<path d="M4 4h16v16H4z" fill="currentColor"/>' },
    wide: { body: '<path d="M0 0h48v24H0z"/>', width: 48 },
  },
  aliases: {
    box: { parent: "square" },
  },
});

function requireFixture() {
  if (FIXTURE === null) throw new Error("Invalid fixture");
  return FIXTURE;
}

describe("buildIconifySvg", () => {
  it("builds an svg with a viewBox and numeric size inherited from the set", () => {
    const svg = buildIconifySvg(requireFixture(), "square");
    expect(svg).toContain('viewBox="0 0 24 24"');
    expect(svg).toContain('width="24"');
    expect(svg).toContain('height="24"');
    expect(svg).not.toContain("1em");
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it("keeps an icon's own width", () => {
    const svg = buildIconifySvg(requireFixture(), "wide");
    expect(svg).toContain('viewBox="0 0 48 24"');
    expect(svg).toContain('width="48"');
  });

  it("resolves aliases", () => {
    expect(buildIconifySvg(requireFixture(), "box")).toBe(
      buildIconifySvg(requireFixture(), "square"),
    );
  });

  it("returns null for a missing name", () => {
    expect(buildIconifySvg(requireFixture(), "missing")).toBeNull();
  });
});

describe("readIconifySet", () => {
  it("rejects data that is not IconifyJSON", () => {
    expect(readIconifySet({ icons: {} })).toBeNull();
    expect(readIconifySet(null)).toBeNull();
  });
});
