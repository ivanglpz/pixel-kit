import { ASSET_MAX_BYTES, type AssetMimeType } from "./assets";

export const OPTIMIZED_MAX_SIDE = 2048;
export const OPTIMIZED_START_QUALITY = 82;
export const OPTIMIZED_MIN_QUALITY = 50;
export const OPTIMIZED_MIN_SIDE = 320;
export const OPTIMIZED_MIME_TYPE = "image/webp";
const QUALITY_STEP = 8;
const SCALE_STEP = 0.85;
const NAME_MAX_LENGTH = 100;
const FALLBACK_NAME = "image";

export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

export interface OptimizationStep {
  readonly size: PixelSize;
  readonly quality: number;
}

export interface SourceImage {
  readonly mimeType: AssetMimeType;
  readonly sizeBytes: number;
  readonly size: PixelSize;
}

function longestSide(size: PixelSize): number {
  return Math.max(size.width, size.height);
}

function scaleSize(size: PixelSize, scale: number): PixelSize {
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

export function fitWithinSide(size: PixelSize, maxSide: number): PixelSize {
  const side = longestSide(size);
  return side <= maxSide ? size : scaleSize(size, maxSide / side);
}

export function firstOptimizationStep(source: PixelSize): OptimizationStep {
  return {
    size: fitWithinSide(source, OPTIMIZED_MAX_SIDE),
    quality: OPTIMIZED_START_QUALITY,
  };
}

export function nextOptimizationStep(
  step: OptimizationStep,
): OptimizationStep | null {
  if (step.quality > OPTIMIZED_MIN_QUALITY) {
    return {
      ...step,
      quality: Math.max(OPTIMIZED_MIN_QUALITY, step.quality - QUALITY_STEP),
    };
  }
  const size = scaleSize(step.size, SCALE_STEP);
  if (longestSide(size) < OPTIMIZED_MIN_SIDE) return null;
  return { ...step, size };
}

export function fitsAssetLimits(source: SourceImage): boolean {
  return (
    source.sizeBytes <= ASSET_MAX_BYTES &&
    longestSide(source.size) <= OPTIMIZED_MAX_SIDE
  );
}

export function keepsOriginalWithoutEncoding(source: SourceImage): boolean {
  return source.mimeType === "image/gif" && fitsAssetLimits(source);
}

export function prefersOriginal(
  source: SourceImage,
  optimizedBytes: number,
): boolean {
  return fitsAssetLimits(source) && source.sizeBytes <= optimizedBytes;
}

function lastPathSegment(url: URL): string {
  const segments = url.pathname.split("/").filter((segment) => segment !== "");
  const last = segments.length === 0 ? "" : segments[segments.length - 1];
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export function remoteImageName(url: URL, name: string | null): string {
  const candidate = (name === null ? lastPathSegment(url) : name).trim();
  const chosen = candidate === "" ? FALLBACK_NAME : candidate;
  return chosen.slice(0, NAME_MAX_LENGTH);
}
