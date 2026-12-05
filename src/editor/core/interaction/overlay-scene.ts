import type { Matrix } from "../matrix";
import type { RenderNode } from "../scene";
import type { Rect } from "../spatial-index";
import type { LineCap, LineJoin } from "../types";

export type OverlayBoxStyle = "selection" | "drop-target" | "draft" | "agent";

export interface OverlayBox {
  readonly style: OverlayBoxStyle;
  readonly world: Matrix;
  readonly width: number;
  readonly height: number;
}

export interface OverlayStroke {
  readonly points: readonly number[];
  readonly color: string;
  readonly width: number;
  readonly lineCap: LineCap;
  readonly lineJoin: LineJoin;
}

export interface OverlayDrag {
  readonly ids: readonly string[];
  readonly dx: number;
  readonly dy: number;
  readonly hidesSource: boolean;
}

export interface OverlayPreview {
  readonly ids: readonly string[];
  readonly nodes: readonly RenderNode[];
}

export interface OverlayTransformer {
  readonly world: Matrix;
  readonly width: number;
  readonly height: number;
  readonly canRotate: boolean;
}

export interface OverlayScene {
  readonly boxes: readonly OverlayBox[];
  readonly dragged: OverlayDrag | null;
  readonly preview: OverlayPreview | null;
  readonly transformer: OverlayTransformer | null;
  readonly editingId: string | null;
  readonly marquee: Rect | null;
  readonly stroke: OverlayStroke | null;
}

export const EMPTY_OVERLAY: OverlayScene = {
  boxes: [],
  dragged: null,
  preview: null,
  transformer: null,
  editingId: null,
  marquee: null,
  stroke: null,
};
