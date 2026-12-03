export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export type ImageHeader =
  | { readonly kind: "raster"; readonly size: ImageSize }
  | { readonly kind: "svg"; readonly size: ImageSize }
  | { readonly kind: "unknown" };

export type ImageCheck =
  | { readonly kind: "ok"; readonly size: ImageSize }
  | { readonly kind: "failed"; readonly reason: string };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const GIF_SIGNATURES = ["GIF87a", "GIF89a"];
const JPEG_START = [0xff, 0xd8];
const JPEG_STANDALONE_MARKERS = [
  0x01, 0xd8, 0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7,
];
const JPEG_NON_FRAME_MARKERS = [0xc4, 0xc8, 0xcc];
const MAX_JPEG_SEGMENTS = 512;
const SVG_SNIFF_LENGTH = 4096;
const SVG_ROOT_PATTERN = /<svg\b[^>]*>/i;
const SVG_LENGTH_PATTERN =
  /^\s*((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?:px)?\s*$/i;
const SVG_DEFAULT_SIZE: ImageSize = { width: 100, height: 100 };
const SVG_EXTERNAL_REFERENCE_PATTERN =
  /\s(?:xlink:)?href\s*=\s*["']\s*(?!data:|#)/i;
const UNKNOWN: ImageHeader = { kind: "unknown" };

function startsWithBytes(bytes: Buffer, signature: readonly number[]): boolean {
  return (
    bytes.length >= signature.length &&
    signature.every((value, index) => bytes[index] === value)
  );
}

function raster(width: number, height: number): ImageHeader {
  return { kind: "raster", size: { width, height } };
}

function readPng(bytes: Buffer): ImageHeader {
  if (bytes.length < 24) return UNKNOWN;
  return raster(bytes.readUInt32BE(16), bytes.readUInt32BE(20));
}

function readGif(bytes: Buffer): ImageHeader {
  if (bytes.length < 10) return UNKNOWN;
  return raster(bytes.readUInt16LE(6), bytes.readUInt16LE(8));
}

function readWebp(bytes: Buffer): ImageHeader {
  if (bytes.length < 30) return UNKNOWN;
  const chunk = bytes.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return raster(
      bytes.readUInt16LE(26) & 0x3fff,
      bytes.readUInt16LE(28) & 0x3fff,
    );
  }
  if (chunk === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return raster((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  if (chunk === "VP8X") {
    return raster(bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1);
  }
  return UNKNOWN;
}

function isJpegFrameMarker(marker: number): boolean {
  return (
    marker >= 0xc0 && marker <= 0xcf && !JPEG_NON_FRAME_MARKERS.includes(marker)
  );
}

function readJpegAt(
  bytes: Buffer,
  offset: number,
  segmentsLeft: number,
): ImageHeader {
  if (segmentsLeft === 0 || offset + 4 > bytes.length) return UNKNOWN;
  if (bytes[offset] !== 0xff) return UNKNOWN;
  const marker = bytes[offset + 1];
  if (marker === undefined) return UNKNOWN;
  if (marker === 0xff) return readJpegAt(bytes, offset + 1, segmentsLeft - 1);
  if (JPEG_STANDALONE_MARKERS.includes(marker)) {
    return readJpegAt(bytes, offset + 2, segmentsLeft - 1);
  }
  if (isJpegFrameMarker(marker)) {
    if (offset + 9 > bytes.length) return UNKNOWN;
    return raster(
      bytes.readUInt16BE(offset + 7),
      bytes.readUInt16BE(offset + 5),
    );
  }
  const length = bytes.readUInt16BE(offset + 2);
  if (length < 2) return UNKNOWN;
  return readJpegAt(bytes, offset + 2 + length, segmentsLeft - 1);
}

function attributeOf(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(
    tag,
  );
  return match?.[1] ?? null;
}

type SvgValue<T> =
  | { readonly kind: "absent" }
  | { readonly kind: "valid"; readonly value: T }
  | { readonly kind: "invalid" };

const ABSENT: SvgValue<never> = { kind: "absent" };
const INVALID: SvgValue<never> = { kind: "invalid" };

function isPositiveSize(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function svgLength(value: string | null): SvgValue<number> {
  if (value === null) return ABSENT;
  const match = SVG_LENGTH_PATTERN.exec(value);
  if (match === null) return INVALID;
  const length = Number(match[1]);
  return isPositiveSize(length) ? { kind: "valid", value: length } : INVALID;
}

function svgViewBoxSize(tag: string): SvgValue<ImageSize> {
  const viewBox = attributeOf(tag, "viewBox");
  if (viewBox === null) return ABSENT;
  const values = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (values.length !== 4 || values.some(Number.isNaN)) return INVALID;
  const [, , width, height] = values;
  if (
    width === undefined ||
    height === undefined ||
    !isPositiveSize(width) ||
    !isPositiveSize(height)
  ) {
    return INVALID;
  }
  return { kind: "valid", value: { width, height } };
}

function sizeFromViewBox(
  width: SvgValue<number>,
  height: SvgValue<number>,
  box: ImageSize,
): ImageSize {
  if (width.kind === "valid") {
    return {
      width: width.value,
      height: (width.value * box.height) / box.width,
    };
  }
  if (height.kind === "valid") {
    return {
      width: (height.value * box.width) / box.height,
      height: height.value,
    };
  }
  return box;
}

function svgSize(tag: string): ImageSize | null {
  const width = svgLength(attributeOf(tag, "width"));
  const height = svgLength(attributeOf(tag, "height"));
  if (width.kind === "invalid" || height.kind === "invalid") return null;
  if (width.kind === "valid" && height.kind === "valid") {
    return { width: width.value, height: height.value };
  }
  const viewBox = svgViewBoxSize(tag);
  if (viewBox.kind === "invalid") return null;
  if (viewBox.kind === "absent") {
    return width.kind === "absent" && height.kind === "absent"
      ? SVG_DEFAULT_SIZE
      : null;
  }
  return sizeFromViewBox(width, height, viewBox.value);
}

function readSvg(bytes: Buffer): ImageHeader {
  const text = bytes.toString(
    "utf8",
    0,
    Math.min(bytes.length, SVG_SNIFF_LENGTH),
  );
  const root = SVG_ROOT_PATTERN.exec(text);
  if (root === null) return UNKNOWN;
  const size = svgSize(root[0]);
  return size === null ? UNKNOWN : { kind: "svg", size };
}

function hasExternalSvgReference(bytes: Buffer): boolean {
  return SVG_EXTERNAL_REFERENCE_PATTERN.test(bytes.toString("utf8"));
}

export function readImageHeader(bytes: Buffer): ImageHeader {
  if (startsWithBytes(bytes, PNG_SIGNATURE)) return readPng(bytes);
  if (GIF_SIGNATURES.includes(bytes.toString("ascii", 0, 6))) {
    return readGif(bytes);
  }
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return readWebp(bytes);
  }
  if (startsWithBytes(bytes, JPEG_START)) {
    return readJpegAt(bytes, 2, MAX_JPEG_SEGMENTS);
  }
  return readSvg(bytes);
}

export function isImageContentType(contentType: string | null): boolean {
  if (contentType === null) return false;
  return contentType.trim().toLowerCase().startsWith("image/");
}

export function checkImageBytes(
  contentType: string | null,
  bytes: Buffer,
  maxSide: number,
): ImageCheck {
  if (!isImageContentType(contentType)) {
    const received = contentType === null ? "no content type" : contentType;
    return {
      kind: "failed",
      reason: `expected an image content type but got ${received}`,
    };
  }
  const header = readImageHeader(bytes);
  if (header.kind === "unknown") {
    return {
      kind: "failed",
      reason: "unsupported image format (use PNG, JPEG, GIF, WebP or SVG)",
    };
  }
  if (header.kind === "svg" && hasExternalSvgReference(bytes)) {
    return {
      kind: "failed",
      reason: "SVG images can only reference embedded data URLs",
    };
  }
  const { width, height } = header.size;
  if (width > maxSide || height > maxSide) {
    return {
      kind: "failed",
      reason: `the image is ${width}×${height} px; the limit is ${maxSide} px per side`,
    };
  }
  return { kind: "ok", size: header.size };
}
