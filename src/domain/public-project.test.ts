import { describe, expect, it } from "vitest";
import type { PageRow } from "@/editor/document";
import {
  parseRevParam,
  publicPagePath,
  resolveInitialPageId,
  toPublicPageIndex,
} from "./public-project";

function pageRow(pageId: string, name: string, order: number): PageRow {
  return {
    pageId,
    name,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: ["root"],
    order,
  };
}

describe("toPublicPageIndex", () => {
  it("lists every page by order with only its id and name", () => {
    const rows = [
      pageRow("p3", "Third", 2),
      pageRow("p1", "First", 0),
      pageRow("p2", "Second", 1),
    ];

    expect(toPublicPageIndex(rows)).toEqual([
      { id: "p1", name: "First" },
      { id: "p2", name: "Second" },
      { id: "p3", name: "Third" },
    ]);
  });

  it("returns an empty list for a project without pages", () => {
    expect(toPublicPageIndex([])).toEqual([]);
  });
});

describe("resolveInitialPageId", () => {
  const pages = [
    { id: "p1", name: "First" },
    { id: "p2", name: "Second" },
  ];

  it("keeps the saved current page when it still exists", () => {
    expect(resolveInitialPageId(pages, "p2")).toBe("p2");
  });

  it("falls back to the first page when the saved one is gone or missing", () => {
    expect(resolveInitialPageId(pages, "deleted")).toBe("p1");
    expect(resolveInitialPageId(pages, null)).toBe("p1");
  });

  it("returns null when there are no pages", () => {
    expect(resolveInitialPageId([], "p1")).toBeNull();
  });
});

describe("parseRevParam", () => {
  it("reads a non-negative integer revision", () => {
    expect(parseRevParam("0")).toBe(0);
    expect(parseRevParam("42")).toBe(42);
  });

  it("rejects anything that is not a plain integer string", () => {
    expect(parseRevParam(undefined)).toBeNull();
    expect(parseRevParam(["1", "2"])).toBeNull();
    expect(parseRevParam("-1")).toBeNull();
    expect(parseRevParam("1.5")).toBeNull();
    expect(parseRevParam("")).toBeNull();
  });
});

describe("publicPagePath", () => {
  it("builds one URL per page and revision", () => {
    expect(publicPagePath("abc", "page 1", 7)).toBe(
      "/api/projects/abc/public/page%201?rev=7",
    );
  });
});
