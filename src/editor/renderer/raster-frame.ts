import type { Matrix } from "../core/matrix";
import type { Bounds } from "./bounds";
import type { RasterizeRequest, RasterizeSize } from "./protocol";

const MAX_EXPORT_SIDE = 16_384;
const MAX_EXPORT_AREA = 64_000_000;

export interface RasterFrame {
  readonly width: number;
  readonly height: number;
  readonly matrix: Matrix;
  readonly background: string | null;
}

interface MarginBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function planContentFrame(
  box: MarginBox,
  size: Extract<RasterizeSize, { kind: "content" }>,
): RasterFrame {
  const longestSide = Math.max(box.width, box.height, 1);
  const ratio = Math.min(
    size.pixelRatio,
    (size.maxSide ?? MAX_EXPORT_SIDE) / longestSide,
    MAX_EXPORT_SIDE / longestSide,
    Math.sqrt(MAX_EXPORT_AREA / Math.max(box.width * box.height, 1)),
  );
  return {
    width: Math.max(1, Math.ceil(box.width * ratio)),
    height: Math.max(1, Math.ceil(box.height * ratio)),
    matrix: [ratio, 0, 0, ratio, -box.left * ratio, -box.top * ratio],
    background: null,
  };
}

function planFitFrame(
  box: MarginBox,
  size: Extract<RasterizeSize, { kind: "fit" }>,
): RasterFrame {
  const width = Math.max(box.width, 1);
  const height = Math.max(box.height, 1);
  const ratio = Math.min(
    size.maxZoom,
    size.width / width,
    size.height / height,
  );
  const offsetX = (size.width - width * ratio) / 2;
  const offsetY = (size.height - height * ratio) / 2;
  return {
    width: size.width,
    height: size.height,
    matrix: [
      ratio,
      0,
      0,
      ratio,
      offsetX - box.left * ratio,
      offsetY - box.top * ratio,
    ],
    background: size.background,
  };
}

export function planRasterFrame(
  bounds: Bounds,
  request: Pick<RasterizeRequest, "margin" | "size">,
): RasterFrame {
  const { margin, size } = request;
  const box: MarginBox = {
    left: bounds.left - margin,
    top: bounds.top - margin,
    width: bounds.right - bounds.left + margin * 2,
    height: bounds.bottom - bounds.top + margin * 2,
  };
  switch (size.kind) {
    case "content":
      return planContentFrame(box, size);
    case "fit":
      return planFitFrame(box, size);
  }
}
