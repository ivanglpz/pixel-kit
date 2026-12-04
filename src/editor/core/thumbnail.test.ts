import { describe, expect, it } from "vitest";
import type { PageState, StoredNode } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  resolveCoverKey,
  selectThumbnailRoots,
  shouldSaveThumbnail,
} from "@/editor/core/thumbnail";
import type { NodeKind } from "@/editor/core/types";

function node(id: string, kind: NodeKind, visible: boolean): StoredNode {
  return {
    id,
    kind,
    parentId: null,
    props: { ...DEFAULT_NODE_PROPS, visible },
    children: [],
    version: 0,
  };
}

function frame(id: string, children: readonly string[]): StoredNode {
  return { ...node(id, "FRAME", true), children };
}

function page(nodes: readonly StoredNode[]): PageState {
  const childIds = nodes.flatMap((entry) => entry.children);
  return {
    id: "page-1",
    status: "loaded",
    name: "Page 1",
    color: "#ffffff",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    variableModeId: null,
    role: "canvas",
    rootIds: nodes
      .map((entry) => entry.id)
      .filter((id) => !childIds.includes(id)),
    nodes: Object.fromEntries(nodes.map((entry) => [entry.id, entry])),
  };
}

describe("selectThumbnailRoots", () => {
  it("frames the first visible top-level frame with content", () => {
    const roots = selectThumbnailRoots(
      page([
        node("text", "TEXT", true),
        {
          ...frame("hidden-frame", ["child-a"]),
          props: { ...DEFAULT_NODE_PROPS, visible: false },
        },
        frame("empty-frame", []),
        frame("frame-with-hidden-child", ["hidden-child"]),
        frame("frame-a", ["child-a"]),
        frame("frame-b", ["child-b"]),
        node("hidden-child", "IMAGE", false),
        node("child-a", "IMAGE", true),
        node("child-b", "IMAGE", true),
      ]),
    );

    expect(roots).toEqual(["frame-a"]);
  });

  it("frames every visible root when no frame has content", () => {
    const roots = selectThumbnailRoots(
      page([node("text", "TEXT", true), frame("empty-frame", [])]),
    );

    expect(roots).toEqual(["text", "empty-frame"]);
  });

  it("frames every visible root when the page has no frame", () => {
    const roots = selectThumbnailRoots(
      page([
        node("text", "TEXT", true),
        node("icon", "ICON", false),
        node("image", "IMAGE", true),
      ]),
    );

    expect(roots).toEqual(["text", "image"]);
  });

  it("returns nothing for an empty page", () => {
    expect(selectThumbnailRoots(page([]))).toEqual([]);
  });
});

const PAGES = [page([]), { ...page([]), id: "page-2" }];

function savedDoc(
  version: number,
  savedVersion: number,
  currentPageId: string,
) {
  return { version, savedVersion, pages: PAGES, currentPageId };
}

describe("shouldSaveThumbnail", () => {
  it("saves once the project opens with its saved content", () => {
    expect(shouldSaveThumbnail(savedDoc(0, 0, "page-1"), null, null)).toBe(
      true,
    );
  });

  it("waits while there are unsaved changes", () => {
    expect(
      shouldSaveThumbnail(
        savedDoc(4, 3, "page-1"),
        { version: 0, coverKey: null },
        null,
      ),
    ).toBe(false);
  });

  it("saves again after an edit is saved", () => {
    expect(
      shouldSaveThumbnail(
        savedDoc(4, 4, "page-1"),
        { version: 0, coverKey: null },
        null,
      ),
    ).toBe(true);
  });

  it("skips the version it already saved", () => {
    expect(
      shouldSaveThumbnail(
        savedDoc(4, 4, "page-1"),
        { version: 4, coverKey: null },
        null,
      ),
    ).toBe(false);
  });
});

describe("shouldSaveThumbnail with a cover page", () => {
  it("waits until the cover page is the current page", () => {
    expect(shouldSaveThumbnail(savedDoc(0, 0, "page-1"), null, "page-2")).toBe(
      false,
    );
  });

  it("saves from the cover page when it is the current page", () => {
    expect(shouldSaveThumbnail(savedDoc(0, 0, "page-2"), null, "page-2")).toBe(
      true,
    );
  });

  it("saves again when the cover changes without edits", () => {
    expect(
      shouldSaveThumbnail(
        savedDoc(4, 4, "page-2"),
        { version: 4, coverKey: null },
        "page-2",
      ),
    ).toBe(true);
  });

  it("follows the current page when the cover page no longer exists", () => {
    expect(
      shouldSaveThumbnail(savedDoc(0, 0, "page-1"), null, "deleted-page"),
    ).toBe(true);
  });
});

describe("resolveCoverKey", () => {
  it("returns the cover page when it exists", () => {
    expect(resolveCoverKey(savedDoc(0, 0, "page-1"), "page-2")).toBe("page-2");
  });

  it("returns null for automatic or deleted covers", () => {
    expect(resolveCoverKey(savedDoc(0, 0, "page-1"), null)).toBeNull();
    expect(resolveCoverKey(savedDoc(0, 0, "page-1"), "gone")).toBeNull();
  });
});
