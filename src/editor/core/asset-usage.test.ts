import { describe, expect, it } from "vitest";
import { EMPTY_VARIABLE_INDEX } from "@/editor/core/document";
import { findImageUsages } from "@/editor/core/asset-usage";
import type {
  DocumentState,
  PageState,
  StoredNode,
} from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";

const PHOTO_URL = "https://cdn.example.com/photo.png?v=1";
const OTHER_URL = "https://cdn.example.com/other.png?v=2";
const ICON_DATA_URL = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

function node(
  id: string,
  src: string,
  parentId: string | null,
  children: readonly string[],
): StoredNode {
  return {
    id,
    kind: "IMAGE",
    parentId,
    props: {
      ...DEFAULT_NODE_PROPS,
      image: { src, width: 100, height: 80, name: id },
    },
    children,
    version: 0,
  };
}

function page(id: string, nodes: readonly StoredNode[]): PageState {
  return {
    id,
    status: "loaded",
    name: id,
    color: "#242424",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: nodes
      .filter((candidate) => candidate.parentId === null)
      .map((candidate) => candidate.id),
    nodes: Object.fromEntries(
      nodes.map((candidate) => [candidate.id, candidate]),
    ),
  };
}

function docWith(pages: readonly PageState[]): DocumentState {
  return {
    schemaVersion: 1,
    pages,
    currentPageId: pages[0]?.id ?? null,
    version: 0,
    savedVersion: 0,
    dirty: [],
    variables: EMPTY_VARIABLE_INDEX,
  };
}

describe("findImageUsages", () => {
  it("counts layers by exact src across every page and nested children", () => {
    const doc = docWith([
      page("page-1", [
        node("frame", PHOTO_URL, null, ["child"]),
        node("child", PHOTO_URL, "frame", ["grandchild"]),
        node("grandchild", OTHER_URL, "child", []),
      ]),
      page("page-2", [node("root", PHOTO_URL, null, [])]),
    ]);

    const usages = findImageUsages(doc.pages);

    expect(usages.get(PHOTO_URL)).toEqual({
      layerCount: 3,
      pageIds: ["page-1", "page-2"],
    });
    expect(usages.get(OTHER_URL)).toEqual({
      layerCount: 1,
      pageIds: ["page-1"],
    });
  });

  it("does not match a src that differs only in its query string", () => {
    const doc = docWith([
      page("page-1", [
        node("a", "https://cdn.example.com/photo.png", null, []),
      ]),
    ]);

    expect(findImageUsages(doc.pages).has(PHOTO_URL)).toBe(false);
  });
});

describe("findImageUsages", () => {
  it("ignores empty sources and data URLs", () => {
    const doc = docWith([
      page("page-1", [
        node("empty", "", null, []),
        node("blank", "   ", null, []),
        node("icon", ICON_DATA_URL, null, []),
      ]),
    ]);

    expect(findImageUsages(doc.pages).size).toBe(0);
  });

  it("returns the same result without mutating the document", () => {
    const doc = docWith([
      page("page-1", [
        node("a", PHOTO_URL, null, []),
        node("b", PHOTO_URL, null, []),
      ]),
    ]);
    const snapshot = structuredClone(doc);

    const first = findImageUsages(doc.pages);
    const second = findImageUsages(doc.pages);

    expect(second).toEqual(first);
    expect(doc).toEqual(snapshot);
  });
});
