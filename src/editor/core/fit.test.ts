import { describe, expect, it } from "vitest";
import type { PageState, StoredNode } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import {
  fitPageViewport,
  nextZoomScale,
  zoomViewportToScale,
} from "@/editor/core/fit";
import type { Viewport } from "@/editor/core/types";
import { MAX_SCALE, MIN_SCALE } from "@/editor/core/viewport";

const SAVED_VIEWPORT: Viewport = {
  scale: { x: 1, y: 1 },
  position: { x: 0, y: 0 },
};

interface Box {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function frame(box: Box): StoredNode {
  return {
    id: box.id,
    kind: "FRAME",
    parentId: null,
    children: [],
    version: 0,
    props: {
      ...DEFAULT_NODE_PROPS,
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
    },
  };
}

function page(boxes: readonly Box[]): PageState {
  return {
    id: "page",
    status: "loaded",
    name: "Page",
    color: "#242424",
    isVisible: true,
    viewport: SAVED_VIEWPORT,
    variableModeId: null,
    role: "canvas",
    rootIds: boxes.map((box) => box.id),
    nodes: Object.fromEntries(boxes.map((box) => [box.id, frame(box)])),
  };
}

describe("fitPageViewport", () => {
  it("centers the frames of a page inside the view", () => {
    const viewport = fitPageViewport(
      page([
        { id: "a", x: 0, y: 0, width: 400, height: 800 },
        { id: "b", x: 600, y: 0, width: 400, height: 800 },
      ]),
      { width: 1000, height: 1000 },
    );

    expect(viewport).toEqual({
      scale: { x: 0.9, y: 0.9 },
      position: { x: 50, y: 140 },
    });
  });

  it("returns null for an empty page or a view without size", () => {
    expect(fitPageViewport(page([]), { width: 800, height: 600 })).toBeNull();
    expect(
      fitPageViewport(page([{ id: "a", x: 0, y: 0, width: 10, height: 10 }]), {
        width: 0,
        height: 600,
      }),
    ).toBeNull();
  });
});

describe("nextZoomScale", () => {
  it("doubles or halves the scale so one click makes a visible change", () => {
    expect(nextZoomScale(1, "in")).toBe(2);
    expect(nextZoomScale(1, "out")).toBe(0.5);
    expect(nextZoomScale(0.9, "in")).toBe(1);
    expect(nextZoomScale(0.9, "out")).toBe(0.5);
  });

  it("stops at the scale limits", () => {
    expect(nextZoomScale(64, "in")).toBe(MAX_SCALE);
    expect(nextZoomScale(0.1, "out")).toBe(MIN_SCALE);
  });
});

describe("zoomViewportToScale", () => {
  it("keeps the center of the view on the same point", () => {
    const viewport = zoomViewportToScale(
      SAVED_VIEWPORT,
      { width: 800, height: 600 },
      2,
    );

    expect(viewport).toEqual({
      scale: { x: 2, y: 2 },
      position: { x: -400, y: -300 },
    });
  });
});
