import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FONT_CATALOG } from "@/editor/core/fonts/font-catalog.data";
import { findFontEntry } from "@/editor/core/fonts/font-entry";
import { DEFAULT_FONT_FAMILY } from "@/editor/core/fonts/resolve-font";
import { FONT_LICENSES } from "@/editor/core/fonts/types";

const PUBLIC_DIR = join(process.cwd(), "public");
const SRC_DIR = join(process.cwd(), "src");
const REMOTE_FONT_SOURCE =
  /(?:\bsrc\s*:[^;]*url\(\s*["']?https?:|@import\s+(?:url\(\s*)?["']?https?:)/i;

function cssFiles(dir: string): readonly string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".css"))
    .map((path) => join(dir, path));
}

function hasRemoteFontSource(path: string): boolean {
  return REMOTE_FONT_SOURCE.test(readFileSync(path, "utf8"));
}

describe("FONT_CATALOG", () => {
  it("has unique families and ids", () => {
    const families = FONT_CATALOG.map((entry) => entry.family);
    const ids = FONT_CATALOG.map((entry) => entry.id);
    expect(new Set(families).size).toBe(families.length);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps weights sorted and between 100 and 900", () => {
    FONT_CATALOG.forEach((entry) => {
      const weights: readonly number[] = entry.weights;
      expect(weights).toEqual(weights.toSorted((a, b) => a - b));
      expect(weights.every((weight) => weight >= 100 && weight <= 900)).toBe(
        true,
      );
    });
  });

  it("only ships OFL or Apache fonts", () => {
    FONT_CATALOG.forEach((entry) => {
      expect(FONT_LICENSES).toContain(entry.license);
    });
  });

  it("has every weight file on disk", () => {
    const missing = FONT_CATALOG.flatMap((entry) =>
      entry.weights
        .map((weight) => `fonts/${entry.id}/${entry.id}-${weight}.ttf`)
        .filter((path) => !existsSync(join(PUBLIC_DIR, path))),
    );
    expect(missing).toEqual([]);
  });

  it("includes the default family", () => {
    expect(findFontEntry(DEFAULT_FONT_FAMILY)?.family).toBe(
      DEFAULT_FONT_FAMILY,
    );
  });

  it("keeps Roboto and Open Sans for existing projects", () => {
    expect(findFontEntry("Roboto")).not.toBeNull();
    expect(findFontEntry("Open Sans")).not.toBeNull();
  });
});

describe("app stylesheets", () => {
  it("load no font from the internet", () => {
    expect(cssFiles(SRC_DIR).filter(hasRemoteFontSource)).toEqual([]);
  });

  it("detect a remote font source", () => {
    expect(
      REMOTE_FONT_SOURCE.test(
        'src: url(https://cdn.example.com/a.woff2) format("woff2");',
      ),
    ).toBe(true);
    expect(
      REMOTE_FONT_SOURCE.test(
        '@import url("https://cdn.example.com/fonts.css");',
      ),
    ).toBe(true);
    expect(
      REMOTE_FONT_SOURCE.test(
        'src: url("/fonts/plus-jakarta-sans/plus-jakarta-sans-400.ttf");',
      ),
    ).toBe(false);
  });
});
