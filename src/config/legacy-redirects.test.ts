import { describe, expect, it } from "vitest";
import { LEGACY_DOCS_REDIRECTS } from "./legacy-redirects";
import { TUTORIAL_SLUGS } from "./tutorials";

function resolveRedirect(path: string): string | null {
  for (const rule of LEGACY_DOCS_REDIRECTS) {
    if (rule.source === path) return rule.destination;
    if (rule.source.endsWith("/:slug")) {
      const prefix = rule.source.slice(0, -"/:slug".length);
      const slug = path.slice(prefix.length + 1);
      if (path.startsWith(`${prefix}/`) && !slug.includes("/")) {
        return rule.destination.replace(":slug", slug);
      }
    }
  }
  return null;
}

describe("legacy docs redirects", () => {
  it("sends the old section and the removed clips and editor pages to /tutorials", () => {
    expect(resolveRedirect("/docs")).toBe("/tutorials");
    expect(resolveRedirect("/docs/clips")).toBe("/tutorials");
    expect(resolveRedirect("/docs/editor")).toBe("/tutorials");
  });

  it("keeps every guide URL alive under /tutorials", () => {
    for (const slug of TUTORIAL_SLUGS) {
      expect(resolveRedirect(`/docs/${slug}`)).toBe(`/tutorials/${slug}`);
    }
  });

  it("is permanent and never touches paths outside /docs", () => {
    expect(LEGACY_DOCS_REDIRECTS.every((rule) => rule.permanent)).toBe(true);
    expect(resolveRedirect("/tutorials")).toBeNull();
    expect(resolveRedirect("/documents/x")).toBeNull();
  });
});
