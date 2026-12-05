import { describe, expect, it } from "vitest";
import type { RenderNode } from "@/editor/core/scene";
import type { RasterContext } from "@/editor/renderer/draw/env";
import { drawRaster, type SmoothableContext } from "@/editor/renderer/raster";

const frame: RenderNode = {
  id: "frame",
  kind: "FRAME",
  children: [],
  world: [1, 0, 0, 1, 0, 0],
  width: 100,
  height: 50,
  opacity: 1,
  fill: "#ffffff",
  stroke: null,
  strokeWidth: 0,
  dash: 0,
  radii: [0, 0, 0, 0],
  shadow: null,
};

function fakeContext(): RasterContext & SmoothableContext {
  const noop = () => undefined;
  const state = new Map<string | symbol, unknown>();
  return new Proxy(
    {},
    {
      get: (_target, key) => (state.has(key) ? state.get(key) : noop),
      set: (_target, key, value) => {
        state.set(key, value);
        return true;
      },
    },
  ) as RasterContext & SmoothableContext;
}

function rasterize(roots: readonly string[], pixelRatio: number) {
  const context = fakeContext();
  const outcome = drawRaster({
    nodes: { frame },
    images: {
      request: () => ({ kind: "error" }),
      peek: () => null,
      bitmapFor: () => null,
    },
    layouts: new WeakMap(),
    isFontReady: () => true,
    request: {
      rootIds: roots,
      margin: 0,
      size: { kind: "content", pixelRatio, maxSide: null },
    },
    background: null,
    createTarget: (width, height) => ({
      surface: { width, height },
      context,
    }),
  });
  return { context, outcome };
}

describe("drawRaster", () => {
  it("draws at the requested pixel ratio with high quality image smoothing", () => {
    const { context, outcome } = rasterize(["frame"], 4);
    expect(outcome).toMatchObject({ kind: "drawn", width: 400, height: 200 });
    expect(context.imageSmoothingEnabled).toBe(true);
    expect(context.imageSmoothingQuality).toBe("high");
  });

  it("reports empty when no root exists", () => {
    expect(rasterize(["missing"], 4).outcome).toEqual({ kind: "empty" });
  });
});
