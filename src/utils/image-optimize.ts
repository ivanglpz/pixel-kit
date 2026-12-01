export const IMAGE_MAX_SIDE_PX = 2560;
export const IMAGE_QUALITY = 0.85;
export const IMAGE_MIN_QUALITY = 0.72;
export const IMAGE_QUALITY_STEP = 0.05;
export const IMAGE_SCALE_STEP = 0.85;
export const IMAGE_MIN_SIDE_PX = 320;

export type EncodeType = "image/webp" | "image/png" | "image/jpeg";

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export interface EncodeAttempt {
  readonly scale: number;
  readonly quality: number;
}

export interface EncodedCandidate {
  readonly size: number;
  readonly type: string;
  readonly width: number;
  readonly height: number;
}

const LOSSY_TYPES: readonly string[] = ["image/webp", "image/jpeg"];
const ALPHA_SOURCE_TYPES: readonly string[] = [
  "image/png",
  "image/webp",
  "image/gif",
];
const GIF_FRAME_MARKER = [0x21, 0xf9, 0x04];
const RGBA_CHANNELS = 4;
const IS_LITTLE_ENDIAN =
  new Uint8Array(Uint32Array.of(0xff).buffer)[0] === 0xff;
const OPAQUE_ALPHA_MASK = IS_LITTLE_ENDIAN ? 0xff000000 : 0x000000ff;

export function fitWithin(size: ImageSize, maxSide: number): ImageSize {
  const longest = Math.max(size.width, size.height);
  if (longest <= maxSide) return size;
  const ratio = maxSide / longest;
  return {
    width: Math.max(1, Math.round(size.width * ratio)),
    height: Math.max(1, Math.round(size.height * ratio)),
  };
}

export function scaleSize(size: ImageSize, scale: number): ImageSize {
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

export function isLossyType(type: string): boolean {
  return LOSSY_TYPES.includes(type);
}

export function canHaveAlpha(sourceType: string): boolean {
  return ALPHA_SOURCE_TYPES.includes(sourceType);
}

export function hasTransparentPixel(rgba: Uint8ClampedArray): boolean {
  const pixels = new Uint32Array(
    rgba.buffer,
    rgba.byteOffset,
    rgba.byteLength / RGBA_CHANNELS,
  );
  return pixels.some(
    (pixel) => (pixel & OPAQUE_ALPHA_MASK) >>> 0 !== OPAQUE_ALPHA_MASK,
  );
}

export function encodeTypesFor(hasAlpha: boolean): readonly EncodeType[] {
  return hasAlpha ? ["image/webp", "image/png"] : ["image/webp", "image/jpeg"];
}

export function countGifFrames(bytes: Uint8Array): number {
  return bytes.reduce(
    (frames, _byte, index) =>
      GIF_FRAME_MARKER.every((byte, offset) => bytes[index + offset] === byte)
        ? frames + 1
        : frames,
    0,
  );
}

export function nextAttempt(
  attempt: EncodeAttempt,
  isLossy: boolean,
  base: ImageSize,
): EncodeAttempt | null {
  if (isLossy && attempt.quality - IMAGE_QUALITY_STEP >= IMAGE_MIN_QUALITY) {
    return { ...attempt, quality: attempt.quality - IMAGE_QUALITY_STEP };
  }
  const scale = attempt.scale * IMAGE_SCALE_STEP;
  const next = scaleSize(base, scale);
  if (Math.max(next.width, next.height) < IMAGE_MIN_SIDE_PX) return null;
  return { ...attempt, scale };
}

export function shouldKeepOriginal(params: {
  readonly original: EncodedCandidate;
  readonly optimized: EncodedCandidate;
  readonly acceptedTypes: readonly string[];
  readonly maxSide: number;
  readonly maxBytes: number | null;
}): boolean {
  const { original, optimized, acceptedTypes, maxSide, maxBytes } = params;
  const isAccepted = acceptedTypes.includes(original.type);
  const fitsSide = Math.max(original.width, original.height) <= maxSide;
  const fitsBytes = maxBytes === null || original.size <= maxBytes;
  return isAccepted && fitsSide && fitsBytes && original.size <= optimized.size;
}

export function renameForType(name: string, type: EncodeType): string {
  const extension = type.slice("image/".length).replace("jpeg", "jpg");
  const base = name.replace(/\.[^./]+$/, "");
  return `${base.length > 0 ? base : "image"}.${extension}`;
}
