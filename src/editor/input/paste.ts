import { SVG } from "../utils/svg";

const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/svg+xml",
];
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const DEFAULT_SVG_SIZE = 32;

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

function readDimension(svg: Element, name: string): number {
  const value = Number.parseFloat(svg.getAttribute(name) ?? "");
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_SVG_SIZE;
}

export function parsePastedSvg(text: string): PastedSvg | null {
  if (!looksLikeSvg(text)) return null;
  const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
  const svg = parsed.querySelector("svg");
  if (svg === null || parsed.querySelector("parsererror") !== null) {
    return null;
  }
  const width = readDimension(svg, "width");
  const height = readDimension(svg, "height");
  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  return {
    src: SVG.Encode(new XMLSerializer().serializeToString(svg)),
    width,
    height,
  };
}
