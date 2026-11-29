import type { OverlayScene } from "../core/interaction/overlay-scene";
import type { SceneDiff } from "../core/scene";
import type { Viewport } from "../core/types";
import type { Surface } from "./surface";

export interface RendererSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export type RasterizeSize =
  | {
      readonly kind: "content";
      readonly pixelRatio: number;
      readonly maxSide: number | null;
    }
  | {
      readonly kind: "fit";
      readonly width: number;
      readonly height: number;
      readonly maxZoom: number;
      readonly background: string;
    };

export interface RasterizeRequest {
  readonly rootIds: readonly string[];
  readonly margin: number;
  readonly size: RasterizeSize;
}

export interface Renderer {
  readonly applyDiff: (diff: SceneDiff) => void;
  readonly setViewport: (viewport: Viewport) => void;
  readonly setOverlay: (overlay: OverlayScene) => void;
  readonly rasterize: (request: RasterizeRequest) => Promise<Blob>;
}

export type ToWorkerMessage =
  | {
      readonly kind: "init";
      readonly content: Surface;
      readonly overlay: Surface;
      readonly size: RendererSize;
    }
  | { readonly kind: "resize"; readonly size: RendererSize }
  | { readonly kind: "diff"; readonly diff: SceneDiff }
  | { readonly kind: "viewport"; readonly viewport: Viewport }
  | { readonly kind: "overlay"; readonly overlay: OverlayScene }
  | {
      readonly kind: "icon-bitmap";
      readonly source: string;
      readonly bitmap: ImageBitmap | null;
    }
  | { readonly kind: "icon-release"; readonly sources: readonly string[] }
  | {
      readonly kind: "export";
      readonly requestId: number;
      readonly request: RasterizeRequest;
    }
  | { readonly kind: "dispose" };

export type FromWorkerMessage =
  | { readonly kind: "ready" }
  | { readonly kind: "fault"; readonly detail: string }
  | {
      readonly kind: "export-done";
      readonly requestId: number;
      readonly blob: Blob | null;
    };
