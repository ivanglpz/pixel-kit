import { describe, expect, it } from "vitest";
import {
  DESCRIPTION_MAX_LENGTH,
  absoluteUrl,
  alternateUrls,
  buildRobotsTxt,
  buildSitemapXml,
  localizedPath,
  projectCardPath,
  projectCardVersion,
  projectJsonLd,
  readSiteUrl,
  serializeJsonLd,
  truncateDescription,
  type PublicProjectShare,
} from "./seo";

const SITE = "https://pixel.example";

const SHARE: PublicProjectShare = {
  id: "665f1c2b9a1e4b0012345678",
  name: "Landing page",
  authorName: "Ada Lovelace",
  previewUrl: "https://cdn.example/preview.png?v=1",
  updatedAt: "2026-11-29T10:00:00.000Z",
};

describe("readSiteUrl", () => {
  it("falls back to the production url when the env var is missing or invalid", () => {
    expect(readSiteUrl(undefined)).toBe("https://pixel-kit.vercel.app");
    expect(readSiteUrl("  ")).toBe("https://pixel-kit.vercel.app");
    expect(readSiteUrl("not a url")).toBe("https://pixel-kit.vercel.app");
    expect(readSiteUrl("ftp://pixel.example")).toBe(
      "https://pixel-kit.vercel.app",
    );
  });

  it("keeps only the origin of a valid url", () => {
    expect(readSiteUrl("https://pixel.example/some/path/")).toBe(SITE);
  });
});

describe("localized urls", () => {
  it("prefixes every locale except the default one", () => {
    expect(localizedPath("/", "en")).toBe("/");
    expect(localizedPath("/", "es")).toBe("/es");
    expect(localizedPath("/login", "es")).toBe("/es/login");
  });

  it("lists one alternate per locale plus x-default", () => {
    expect(alternateUrls("/login", SITE)).toEqual([
      { hrefLang: "en", href: `${SITE}/login` },
      { hrefLang: "es", href: `${SITE}/es/login` },
      { hrefLang: "x-default", href: `${SITE}/login` },
    ]);
  });

  it("leaves absolute image urls untouched", () => {
    expect(absoluteUrl("https://cdn.example/a.png", SITE)).toBe(
      "https://cdn.example/a.png",
    );
    expect(absoluteUrl("/api/og/project/1?v=a", SITE)).toBe(
      `${SITE}/api/og/project/1?v=a`,
    );
  });
});

describe("truncateDescription", () => {
  it("collapses whitespace and keeps short text as is", () => {
    expect(
      truncateDescription("  A   design\n editor ", DESCRIPTION_MAX_LENGTH),
    ).toBe("A design editor");
  });

  it("cuts long text at a word boundary within the limit", () => {
    const result = truncateDescription("one two three four five six", 16);
    expect(result).toBe("one two three…");
    expect(result.length).toBeLessThanOrEqual(16);
  });

  it("cuts mid-word when there is no space near the limit", () => {
    expect(truncateDescription("abcdefghijklmnopqrstuvwxyz", 10)).toBe(
      "abcdefghi…",
    );
  });
});

describe("project card url", () => {
  it("changes its version when the name, author or thumbnail change", () => {
    const base = projectCardVersion(SHARE);
    expect(projectCardVersion({ ...SHARE })).toBe(base);
    expect(projectCardVersion({ ...SHARE, name: "Other" })).not.toBe(base);
    expect(projectCardVersion({ ...SHARE, authorName: null })).not.toBe(base);
    expect(
      projectCardVersion({ ...SHARE, previewUrl: `${SHARE.previewUrl}2` }),
    ).not.toBe(base);
  });

  it("points at the card endpoint with the version", () => {
    expect(projectCardPath(SHARE)).toBe(
      `/api/og/project/${SHARE.id}?v=${projectCardVersion(SHARE)}`,
    );
  });
});

describe("serializeJsonLd", () => {
  it("cannot close the script tag from a user-provided name", () => {
    const json = serializeJsonLd({
      name: "</script><script>alert(1)</script>",
    });
    expect(json).not.toContain("<");
    expect(json).not.toContain(">");
    expect(JSON.parse(json)).toEqual({
      name: "</script><script>alert(1)</script>",
    });
  });

  it("round-trips ampersands and line separators", () => {
    const value = { name: "A & B\u2028C\u2029D" };
    expect(JSON.parse(serializeJsonLd(value))).toEqual(value);
  });
});

describe("projectJsonLd", () => {
  it("describes the shared design with its author and card image", () => {
    expect(
      projectJsonLd({
        share: SHARE,
        description: "A design",
        locale: "es",
        siteUrl: SITE,
      }),
    ).toMatchObject({
      "@type": "CreativeWork",
      name: "Landing page",
      url: `${SITE}/es/project/${SHARE.id}`,
      image: `${SITE}${projectCardPath(SHARE)}`,
      dateModified: SHARE.updatedAt,
      author: { "@type": "Person", name: "Ada Lovelace" },
    });
  });

  it("omits the author and date when they are unknown", () => {
    const data = projectJsonLd({
      share: { ...SHARE, authorName: null, updatedAt: null },
      description: "A design",
      locale: "en",
      siteUrl: SITE,
    });
    expect(data).not.toHaveProperty("author");
    expect(data).not.toHaveProperty("dateModified");
  });
});

describe("sitemap and robots", () => {
  it("lists every path once per locale with hreflang alternates", () => {
    const xml = buildSitemapXml(["/", "/login"], SITE);
    expect(xml.match(/<url>/g)).toHaveLength(4);
    expect(xml).toContain(`<loc>${SITE}/es/login</loc>`);
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`,
    );
  });

  it("keeps the app and the api out of crawlers but lets the share cards through", () => {
    const robots = buildRobotsTxt(SITE);
    expect(robots).toContain("Allow: /api/og/");
    expect(robots).toContain("Disallow: /api/");
    expect(robots).toContain("Disallow: /app");
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
