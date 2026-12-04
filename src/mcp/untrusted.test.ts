import { describe, expect, it } from "vitest";
import {
  MAX_USER_TEXT_CHARS,
  sanitizeDeep,
  sanitizeUserText,
  TRUNCATION_MARK,
  USER_CONTENT_NOTICE,
  USER_CONTENT_NOTICE_KEY,
  withUserContentNotice,
} from "./untrusted";

const TAG_LATIN_A = String.fromCodePoint(0xe0041);
const RIGHT_TO_LEFT_OVERRIDE = String.fromCodePoint(0x202e);
const ZERO_WIDTH_SPACE = String.fromCodePoint(0x200b);
const NULL_BYTE = String.fromCodePoint(0);
const ESCAPE = String.fromCodePoint(0x1b);

describe("sanitizeUserText", () => {
  it("keeps ordinary text, accents, emoji, tabs and line breaks", () => {
    const text = "Botón «Comprar» 🛒\n\tSegunda línea";

    expect(sanitizeUserText(text)).toBe(text);
  });

  it("removes invisible tag characters used to hide instructions", () => {
    expect(sanitizeUserText(`Hero${TAG_LATIN_A}${TAG_LATIN_A}`)).toBe("Hero");
  });

  it("removes bidi overrides, zero-width characters and control codes", () => {
    const hidden = `a${RIGHT_TO_LEFT_OVERRIDE}b${ZERO_WIDTH_SPACE}c${NULL_BYTE}d${ESCAPE}e`;

    expect(sanitizeUserText(hidden)).toBe("abcde");
  });

  it("cuts long text at the limit and marks the cut", () => {
    const cut = sanitizeUserText("x".repeat(50), 10);

    expect(Array.from(cut)).toHaveLength(10);
    expect(cut.endsWith(TRUNCATION_MARK)).toBe(true);
  });

  it("leaves text of exactly the limit untouched", () => {
    const text = "y".repeat(MAX_USER_TEXT_CHARS);

    expect(sanitizeUserText(text)).toBe(text);
  });

  it("counts emoji as one character when cutting", () => {
    expect(sanitizeUserText("🛒🛒🛒🛒", 3)).toBe(`🛒🛒${TRUNCATION_MARK}`);
  });
});

describe("sanitizeDeep", () => {
  it("cleans strings inside nested objects and arrays, keys included", () => {
    const cleaned = sanitizeDeep({
      [`na${ZERO_WIDTH_SPACE}me`]: `Card${TAG_LATIN_A}`,
      rows: [{ label: `a${NULL_BYTE}b` }, 3, null, true],
    });

    expect(cleaned).toEqual({
      name: "Card",
      rows: [{ label: "ab" }, 3, null, true],
    });
  });

  it("passes numbers, booleans and null through", () => {
    expect(sanitizeDeep(12)).toBe(12);
    expect(sanitizeDeep(false)).toBe(false);
    expect(sanitizeDeep(null)).toBeNull();
  });
});

describe("withUserContentNotice", () => {
  it("puts a typed notice line before the data", () => {
    const text = withUserContentNotice("rev: 3");

    expect(text).toBe(
      `${USER_CONTENT_NOTICE_KEY}: ${JSON.stringify(USER_CONTENT_NOTICE)}\nrev: 3`,
    );
  });
});
