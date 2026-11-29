import { SVG } from "../utils/svg";
import {
  DEFAULT_SVG_SIZE,
  sanitizeSvgMarkup,
  type SvgSize,
  type SvgSizeAttributes,
} from "../utils/sanitize-svg";

const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/svg+xml",
];

export interface PastedSvg {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

export function isSupportedImageType(type: string): boolean {
  return SUPPORTED_IMAGE_TYPES.includes(type.toLowerCase());
}

export function looksLikeSvg(text: string): boolean {
  return text.startsWith("<svg") && text.endsWith("</svg>");
}

function readDimension(attribute: string | null): number {
  if (attribute === null) return DEFAULT_SVG_SIZE;
  const value = Number.parseFloat(attribute);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_SVG_SIZE;
}

function resolvePastedSvgSize({ width, height }: SvgSizeAttributes): SvgSize {
  return { width: readDimension(width), height: readDimension(height) };
}

export function parsePastedSvg(text: string): PastedSvg | null {
  if (!looksLikeSvg(text)) return null;
  const sanitized = sanitizeSvgMarkup(text, resolvePastedSvgSize);
  if (sanitized === null) return null;
  return {
    src: SVG.Encode(sanitized.markup),
    width: sanitized.width,
    height: sanitized.height,
  };
}
