import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import { ASSET_MAX_BYTES, type AssetMimeType } from "@/domain/assets";
import {
  firstOptimizationStep,
  fitsAssetLimits,
  keepsOriginalWithoutEncoding,
  nextOptimizationStep,
  prefersOriginal,
  type OptimizationStep,
  type SourceImage,
} from "@/domain/image-optimization";
import { downloadImage, type ImageDownloadLimits } from "./fetch-image";
import {
  isImageContentType,
  readImageHeader,
  type ImageSize,
} from "./image-header";

const DOWNLOAD_LIMITS: ImageDownloadLimits = {
  timeoutMs: 10_000,
  maxBytes: 15 * 1024 * 1024,
  maxRedirects: 3,
};
const MAX_SOURCE_SIDE = 6000;
const PNG_SIGNATURE = "\x89PNG";
const GIF_SIGNATURE = "GIF8";
const JPEG_SIGNATURE = "\xff\xd8";

export type OptimizedImageFetch =
  | { readonly kind: "ready"; readonly bytes: Buffer }
  | { readonly kind: "download-failed"; readonly detail: string }
  | { readonly kind: "unsupported-type" }
  | { readonly kind: "too-large"; readonly detail: string };

function sniffMimeType(bytes: Buffer): AssetMimeType | null {
  const head = bytes.toString("latin1", 0, 4);
  if (head === PNG_SIGNATURE) return "image/png";
  if (head === GIF_SIGNATURE) return "image/gif";
  if (head.startsWith(JPEG_SIGNATURE)) return "image/jpeg";
  if (head === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

async function decode(bytes: Buffer): Promise<Image | null> {
  try {
    return await loadImage(bytes);
  } catch {
    return null;
  }
}

function encodeStep(image: Image, step: OptimizationStep): Promise<Buffer> {
  const canvas = createCanvas(step.size.width, step.size.height);
  canvas
    .getContext("2d")
    .drawImage(image, 0, 0, step.size.width, step.size.height);
  return canvas.encode("webp", step.quality);
}

async function encodeUntilFits(
  image: Image,
  step: OptimizationStep,
): Promise<Buffer | null> {
  const encoded = await encodeStep(image, step);
  if (encoded.length <= ASSET_MAX_BYTES) return encoded;
  const next = nextOptimizationStep(step);
  return next === null ? null : encodeUntilFits(image, next);
}

function oversizedDetail(size: ImageSize): string | null {
  const { width, height } = size;
  if (width <= MAX_SOURCE_SIDE && height <= MAX_SOURCE_SIDE) return null;
  return `the image is ${width}×${height} px; the limit is ${MAX_SOURCE_SIDE} px per side`;
}

async function encodeSource(
  bytes: Buffer,
  source: SourceImage,
): Promise<OptimizedImageFetch> {
  const image = await decode(bytes);
  if (image === null) return { kind: "unsupported-type" };
  const optimized = await encodeUntilFits(
    image,
    firstOptimizationStep(source.size),
  );
  if (optimized === null) {
    if (fitsAssetLimits(source)) return { kind: "ready", bytes };
    return {
      kind: "too-large",
      detail: "it couldn't be compressed under the asset limit",
    };
  }
  return {
    kind: "ready",
    bytes: prefersOriginal(source, optimized.length) ? bytes : optimized,
  };
}

async function optimize(
  bytes: Buffer,
  contentType: string | null,
): Promise<OptimizedImageFetch> {
  const mimeType = sniffMimeType(bytes);
  const header = readImageHeader(bytes);
  if (
    !isImageContentType(contentType) ||
    mimeType === null ||
    header.kind !== "raster"
  ) {
    return { kind: "unsupported-type" };
  }
  const detail = oversizedDetail(header.size);
  if (detail !== null) return { kind: "too-large", detail };
  const source: SourceImage = {
    mimeType,
    sizeBytes: bytes.length,
    size: header.size,
  };
  if (keepsOriginalWithoutEncoding(source)) return { kind: "ready", bytes };
  return encodeSource(bytes, source);
}

export async function fetchOptimizedImage(
  src: string,
): Promise<OptimizedImageFetch> {
  const download = await downloadImage(src, DOWNLOAD_LIMITS);
  if (download.kind === "failed") {
    return { kind: "download-failed", detail: download.reason };
  }
  return optimize(download.bytes, download.contentType);
}
