import type { Matrix } from "../../core/matrix";
import type { RenderNode, TextRenderNode } from "../../core/scene";
import type { VisibleIds } from "../render-index";
import type { ShadowCache } from "../shadow-cache";
import type { TextLine } from "../text-layout";

export interface DrawableImage {
  readonly width: number;
  readonly height: number;
}

export interface RasterContext {
  globalAlpha: number;
  lineWidth: number;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  get fillStyle(): unknown;
  set fillStyle(value: string);
  get strokeStyle(): unknown;
  set strokeStyle(value: string);
  get shadowColor(): unknown;
  set shadowColor(value: string);
  get font(): unknown;
  set font(value: string);
  get lineCap(): unknown;
  set lineCap(value: CanvasLineCap);
  get lineJoin(): unknown;
  set lineJoin(value: CanvasLineJoin);
  get textAlign(): unknown;
  set textAlign(value: CanvasTextAlign);
  get textBaseline(): unknown;
  set textBaseline(value: CanvasTextBaseline);
  save(): void;
  restore(): void;
  setTransform(
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
  ): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arcTo(x1: number, y1: number, x2: number, y2: number, radius: number): void;
  rect(x: number, y: number, width: number, height: number): void;
  clip(): void;
  fill(): void;
  stroke(): void;
  fillRect(x: number, y: number, width: number, height: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { readonly width: number };
  setLineDash(segments: readonly number[]): void;
  drawImage(
    image: CanvasImageSource | DrawableImage,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void;
  drawImage(
    image: CanvasImageSource | DrawableImage,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ): void;
}

export type DrawContext = RasterContext;

export type DrawImageEntry =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly bitmap: DrawableImage }
  | { readonly kind: "error" };

export interface DrawImages {
  readonly request: (src: string) => DrawImageEntry;
  readonly peek: (key: string) => DrawImageEntry | null;
  readonly bitmapFor: (
    key: string,
    targetWidth: number,
  ) => DrawableImage | null;
}

export interface DrawEnv {
  readonly ctx: DrawContext;
  readonly nodes: Readonly<Record<string, RenderNode>>;
  readonly base: Matrix;
  readonly deviceScale: number;
  readonly images: DrawImages;
  readonly visible: VisibleIds | null;
  readonly hidden: VisibleIds | null;
  readonly shadows: ShadowCache | null;
  readonly isShadowEnabled: boolean;
  readonly shadowShift: number;
  readonly layouts: WeakMap<TextRenderNode, readonly TextLine[]>;
  readonly isFontReady: (family: string, weight: number) => boolean;
}
