import type { RenderNode, TextRenderNode } from "../core/scene";
import { nodeBounds, unionBounds, type Bounds } from "./bounds";
import { drawScene } from "./draw";
import type { DrawImages, RasterContext } from "./draw/env";
import type { RasterizeRequest } from "./protocol";
import { planRasterFrame, type RasterFrame } from "./raster-frame";
import type { TextLine } from "./text-layout";

export interface SmoothableContext {
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: ImageSmoothingQuality;
}

export interface RasterTarget<TSurface> {
  readonly surface: TSurface;
  readonly context: RasterContext & SmoothableContext;
}

export interface RasterInput<TSurface> {
  readonly nodes: Readonly<Record<string, RenderNode>>;
  readonly images: DrawImages;
  readonly layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
  readonly isFontReady: (family: string, weight: number) => boolean;
  readonly request: RasterizeRequest;
  readonly background: string | null;
  readonly createTarget: (
    width: number,
    height: number,
  ) => RasterTarget<TSurface> | null;
}

export type RasterOutcome<TSurface> =
  | { readonly kind: "empty" }
  | { readonly kind: "unavailable" }
  | {
      readonly kind: "drawn";
      readonly surface: TSurface;
      readonly width: number;
      readonly height: number;
      readonly bounds: Bounds;
    };

function rootBoundsOf(
  nodes: Readonly<Record<string, RenderNode>>,
  roots: readonly string[],
): Bounds | null {
  return unionBounds(
    roots.flatMap((id) => {
      const node = nodes[id];
      return node === undefined ? [] : [nodeBounds(node)];
    }),
  );
}

function drawRootScene<TSurface>(
  input: RasterInput<TSurface>,
  context: RasterContext,
  frame: RasterFrame,
  roots: readonly string[],
) {
  const background = frame.background ?? input.background;
  if (background !== null) {
    context.fillStyle = background;
    context.fillRect(0, 0, frame.width, frame.height);
  }
  drawScene(
    {
      ctx: context,
      nodes: input.nodes,
      base: frame.matrix,
      deviceScale: Math.hypot(frame.matrix[0], frame.matrix[1]),
      images: input.images,
      visible: null,
      hidden: null,
      shadows: null,
      isShadowEnabled: true,
      shadowShift: 0,
      layouts: input.layouts,
      isFontReady: input.isFontReady,
    },
    roots,
  );
}

export function drawRaster<TSurface>(
  input: RasterInput<TSurface>,
): RasterOutcome<TSurface> {
  const { nodes, request } = input;
  const roots = request.rootIds.filter((id) => Object.hasOwn(nodes, id));
  const bounds = rootBoundsOf(nodes, roots);
  if (bounds === null) return { kind: "empty" };

  const frame = planRasterFrame(bounds, request);
  const target = input.createTarget(frame.width, frame.height);
  if (target === null) return { kind: "unavailable" };
  target.context.imageSmoothingEnabled = true;
  target.context.imageSmoothingQuality = "high";
  drawRootScene(input, target.context, frame, roots);
  return {
    kind: "drawn",
    surface: target.surface,
    width: frame.width,
    height: frame.height,
    bounds,
  };
}
