import { describe, expect, it } from "vitest";
import {
  buildDesignWidgetHtml,
  buildWidgetResourceMeta,
  DESIGN_WIDGET_URI,
  nextFrameSrc,
  parseToolResultMessage,
  parseToolResultWith,
  type FrameState,
} from "./design-widget";

const STRUCTURED = {
  projectId: "p1",
  projectName: "Landing",
  pageId: "home",
  rev: 4,
  pages: [
    { id: "home", name: "Home" },
    { id: "pricing", name: "Pricing" },
  ],
  truncated: false,
};

const HIDDEN = {
  embedUrls: {
    en: "https://pixel.test/embed/v1.a.b",
    es: "https://pixel.test/es/embed/v1.a.b",
  },
  expiresAt: 2_000_000,
};

function message(params: unknown, method = "ui/notifications/tool-result") {
  return { jsonrpc: "2.0", method, params };
}

describe("parseToolResultMessage", () => {
  it("reads the page data and the hidden links", () => {
    expect(
      parseToolResultMessage(
        message({ structuredContent: STRUCTURED, _meta: HIDDEN }),
      ),
    ).toEqual({
      ...STRUCTURED,
      embedUrls: HIDDEN.embedUrls,
      expiresAt: HIDDEN.expiresAt,
    });
  });

  it("falls back to links found in the structured content", () => {
    expect(
      parseToolResultMessage(
        message({ structuredContent: { ...STRUCTURED, ...HIDDEN } }),
      )?.embedUrls,
    ).toEqual(HIDDEN.embedUrls);
  });

  it("returns no links when the host sends none", () => {
    expect(
      parseToolResultMessage(message({ structuredContent: STRUCTURED })),
    ).toMatchObject({ embedUrls: null, expiresAt: null });
  });

  it("drops page entries with the wrong shape", () => {
    const result = parseToolResultMessage(
      message({
        structuredContent: {
          ...STRUCTURED,
          pages: [{ id: "home", name: "Home" }, { id: 3 }, null],
        },
      }),
    );

    expect(result?.pages).toEqual([{ id: "home", name: "Home" }]);
  });
});

describe("parseToolResultMessage envelope", () => {
  it("ignores anything that is not a tool result in JSON-RPC 2.0", () => {
    const params = { structuredContent: STRUCTURED, _meta: HIDDEN };

    expect(parseToolResultMessage(null)).toBeNull();
    expect(parseToolResultMessage("text")).toBeNull();
    expect(
      parseToolResultMessage({ ...message(params), jsonrpc: "1.0" }),
    ).toBeNull();
    expect(
      parseToolResultMessage(message(params, "ui/notifications/other")),
    ).toBeNull();
    expect(parseToolResultMessage(message(null))).toBeNull();
    expect(parseToolResultMessage(message({}))).toBeNull();
    expect(
      parseToolResultMessage(
        message({ structuredContent: { ...STRUCTURED, rev: "4" } }),
      ),
    ).toBeNull();
    expect(
      parseToolResultMessage(
        message({ structuredContent: { ...STRUCTURED, pages: "none" } }),
      ),
    ).toBeNull();
  });
});

describe("nextFrameSrc", () => {
  const current: FrameState = {
    src: "https://pixel.test/embed/old",
    pageId: "home",
    rev: 4,
    expiresAt: 1000,
  };
  const incoming: FrameState = {
    src: "https://pixel.test/embed/new",
    pageId: "home",
    rev: 4,
    expiresAt: 5000,
  };

  it("takes the first link", () => {
    expect(nextFrameSrc(null, incoming, 0)).toBe(incoming);
  });

  it("keeps the frame when the revision and the page did not change", () => {
    expect(nextFrameSrc(current, incoming, 500)).toBe(current);
  });

  it("changes the frame when the revision or the page changed", () => {
    expect(nextFrameSrc(current, { ...incoming, rev: 5 }, 500)).toEqual({
      ...incoming,
      rev: 5,
    });
    expect(
      nextFrameSrc(current, { ...incoming, pageId: "pricing" }, 500),
    ).toMatchObject({ pageId: "pricing" });
  });

  it("changes the frame when the current link expired", () => {
    expect(nextFrameSrc(current, incoming, 1000)).toBe(incoming);
  });

  it("ignores a late result with an older revision", () => {
    expect(nextFrameSrc(current, { ...incoming, rev: 3 }, 500)).toBe(current);
  });
});

describe("buildDesignWidgetHtml", () => {
  const html = buildDesignWidgetHtml("https://pixel.test", {
    en: { pages: "Page", openFailed: "Could not show it" },
    es: { pages: "Página", openFailed: "No se pudo mostrar" },
  });

  it("has no external scripts and no comments", () => {
    expect(html).not.toMatch(/<script[^>]*\ssrc=/);
    expect(html).not.toContain("<!--");
    expect(html).not.toContain("/*");
    expect(html).not.toMatch(/^\s*\/\//m);
  });

  it("carries the texts in English and Spanish", () => {
    expect(html).toContain("Could not show it");
    expect(html).toContain("No se pudo mostrar");
    expect(html).toContain("Página");
  });

  it("embeds the pure functions that run in the widget", () => {
    expect(html).toContain(parseToolResultWith.toString());
    expect(html).toContain(nextFrameSrc.toString());
  });

  it("frames the viewer with a sandbox", () => {
    expect(html).toContain('sandbox="allow-scripts allow-same-origin"');
  });

  it("cannot be closed early by a label", () => {
    const hostile = buildDesignWidgetHtml("https://pixel.test", {
      en: { pages: "</script><b>", openFailed: "x" },
      es: { pages: "y", openFailed: "z" },
    });

    expect(hostile).not.toContain("</script><b>");
  });
});

describe("buildWidgetResourceMeta", () => {
  it("declares the viewer origin as domain and frame domain", () => {
    expect(buildWidgetResourceMeta("https://pixel.test")).toMatchObject({
      ui: {
        domain: "https://pixel.test",
        csp: { frameDomains: ["https://pixel.test"] },
      },
      "openai/widgetDomain": "https://pixel.test",
      "openai/widgetCSP": { frame_domains: ["https://pixel.test"] },
    });
  });

  it("uses a versioned resource URI", () => {
    expect(DESIGN_WIDGET_URI).toMatch(/^ui:\/\/widget\/.+-v\d+\.html$/);
  });
});
