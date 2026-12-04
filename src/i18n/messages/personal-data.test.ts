import { describe, expect, it } from "vitest";
import { en } from "./en";
import { es } from "./es";

const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;

const PHONE = /\+?\d[\d\s().-]{7,}\d/;

const COUNTRIES = /guatemala|estados unidos|united states|m[eé]xico|espa[nñ]a/i;

function collectStrings(value: unknown): readonly string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(collectStrings);
}

describe.each([
  ["en", en],
  ["es", es],
])("%s legal and trust messages", (_locale, messages) => {
  const texts = [
    ...collectStrings(messages.legal),
    ...collectStrings(messages.trust),
  ];

  it("hold no email, phone number or country", () => {
    texts.forEach((text) => {
      expect(text).not.toMatch(EMAIL);
      expect(text).not.toMatch(PHONE);
      expect(text).not.toMatch(COUNTRIES);
    });
  });

  it("name no governing law", () => {
    expect(Object.keys(messages.legal.terms)).not.toContain("law");
  });
});
