import type { Matrix } from "../../core/matrix";
import type { RenderNode, TextRenderNode } from "../../core/scene";
import type { ImageCache } from "../image-cache";
import type { VisibleIds } from "../render-index";
import type { TextLine } from "../text-layout";

export type DrawContext = OffscreenCanvasRenderingContext2D;

export interface DrawEnv {
  readonly ctx: DrawContext;
  readonly nodes: Readonly<Record<string, RenderNode>>;
  readonly base: Matrix;
  readonly deviceScale: number;
  readonly images: ImageCache;
  readonly visible: VisibleIds | null;
  readonly layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
}
