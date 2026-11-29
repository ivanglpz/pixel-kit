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

function page(nodes: readonly StoredNode[]): PageState {
  return {
    id: "page-1",
    name: "Page 1",
    color: "#ffffff",
    isVisible: true,
    viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
    rootIds: nodes.map((entry) => entry.id),
    nodes: Object.fromEntries(nodes.map((entry) => [entry.id, entry])),
  };
}

describe("selectThumbnailRoots", () => {
  it("frames the first visible top-level frame", () => {
    const roots = selectThumbnailRoots(
      page([
        node("text", "TEXT", true),
        node("hidden-frame", "FRAME", false),
        node("frame-a", "FRAME", true),
        node("frame-b", "FRAME", true),
      ]),
    );

    expect(roots).toEqual(["frame-a"]);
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
