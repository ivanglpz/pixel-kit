import type { Matrix } from "../../core/matrix";
import type { RenderNode, TextRenderNode } from "../../core/scene";
import type { ImageCache } from "../image-cache";
import type { VisibleIds } from "../render-index";
import type { SurfaceContext } from "../surface";
import type { ShadowCache } from "../shadow-cache";
import type { TextLine } from "../text-layout";

export type DrawContext = SurfaceContext;

export interface DrawEnv {
  readonly ctx: DrawContext;
  readonly nodes: Readonly<Record<string, RenderNode>>;
  readonly base: Matrix;
  readonly deviceScale: number;
  readonly images: ImageCache;
  readonly visible: VisibleIds | null;
  readonly hidden: VisibleIds | null;
  readonly shadows: ShadowCache | null;
  readonly isShadowEnabled: boolean;
  readonly shadowShift: number;
  readonly layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
}
