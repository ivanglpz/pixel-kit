import { describe, expect, it } from "vitest";
import type { PageState, StoredNode } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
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

describe("shouldSaveThumbnail", () => {
  it("saves once the project opens with its saved content", () => {
    expect(shouldSaveThumbnail({ version: 0, savedVersion: 0 }, null)).toBe(
      true,
    );
  });

  it("waits while there are unsaved changes", () => {
    expect(shouldSaveThumbnail({ version: 4, savedVersion: 3 }, 0)).toBe(false);
  });

  it("saves again after an edit is saved", () => {
    expect(shouldSaveThumbnail({ version: 4, savedVersion: 4 }, 0)).toBe(true);
  });

  it("skips the version it already saved", () => {
    expect(shouldSaveThumbnail({ version: 4, savedVersion: 4 }, 4)).toBe(false);
  });
});
