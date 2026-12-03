import { createCanvas, type Canvas } from "@napi-rs/canvas";
import type { ComponentIndex } from "../../core/components/index-components";
import type { PageState } from "../../core/document";
import type { FontFaceRequest } from "../../core/fonts/types";
import {
  buildScene,
  type RenderNode,
  type TextRenderNode,
} from "../../core/scene";
import type { Bounds } from "../bounds";
import { exportSourcesOf } from "../export-sources";
import { drawRaster, type RasterTarget } from "../raster";
import type { TextLine } from "../text-layout";
import { registerServerFonts } from "./fonts";
import { screenshotRequestOf, type ScreenshotSize } from "./screenshot-request";
import { loadStaticImages, type IconSource } from "./static-images";

export interface PageRasterOptions extends ScreenshotSize {
  readonly components: ComponentIndex;
  readonly nodeId: string | null;
  readonly background: string | null;
}

export type PageRaster =
  | {
      readonly kind: "png";
      readonly png: Buffer;
      readonly width: number;
      readonly height: number;
      readonly bounds: Bounds;
      readonly warnings: readonly string[];
    }
  | { readonly kind: "empty" }
  | { readonly kind: "node-not-found" };

function createNodeTarget(width: number, height: number): RasterTarget<Canvas> {
  const surface = createCanvas(width, height);
  return { surface, context: surface.getContext("2d") };
}

function iconSourcesOf(
  nodes: Readonly<Record<string, RenderNode>>,
  sources: readonly string[],
): readonly IconSource[] {
  return Object.values(nodes).flatMap((node) =>
    node.kind === "ICON" && sources.includes(node.source)
      ? [
          {
            source: node.source,
            width: node.sourceWidth,
            height: node.sourceHeight,
          },
        ]
      : [],
  );
}

function fontWarnings(
  missing: readonly FontFaceRequest[],
  unknownFamilies: readonly string[],
): readonly string[] {
  return [
    ...missing.map(
      (face) =>
        `font ${face.family} ${face.weight} could not be loaded; text uses a fallback`,
    ),
    ...unknownFamilies.map(
      (family) => `font ${family} is not in the catalog; text uses a fallback`,
    ),
  ];
}

function backgroundOf(
  options: PageRasterOptions,
  sceneBackground: string | null,
): string | null {
  if (options.background !== null) return options.background;
  return options.nodeId === null ? sceneBackground : null;
}

export async function rasterizePage(
  page: PageState,
  options: PageRasterOptions,
): Promise<PageRaster> {
  const scene = buildScene(page, null, options.components);
  if (options.nodeId !== null && !Object.hasOwn(scene.nodes, options.nodeId)) {
    return { kind: "node-not-found" };
  }
  const rootIds = options.nodeId === null ? scene.rootIds : [options.nodeId];
  const sources = exportSourcesOf(scene.nodes, rootIds);
  const missingFonts = registerServerFonts(sources.fontFaces);
  const loaded = await loadStaticImages(
    sources.images,
    iconSourcesOf(scene.nodes, sources.icons),
  );
  const outcome = drawRaster({
    nodes: scene.nodes,
    images: loaded.images,
    layouts: new WeakMap<TextRenderNode, readonly TextLine[]>(),
    isFontReady: () => true,
    request: screenshotRequestOf(rootIds, options),
    background: backgroundOf(options, scene.background),
    createTarget: createNodeTarget,
  });
  if (outcome.kind === "empty") return { kind: "empty" };
  if (outcome.kind === "unavailable") {
    throw new Error("The server canvas is unavailable");
  }
  return {
    kind: "png",
    png: await outcome.surface.encode("png"),
    width: outcome.width,
    height: outcome.height,
    bounds: outcome.bounds,
    warnings: [
      ...fontWarnings(missingFonts, sources.unknownFamilies),
      ...loaded.warnings,
    ],
  };
}
