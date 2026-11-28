import { SVG } from "../utils/svg";

const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/svg+xml",
];
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const DEFAULT_SVG_SIZE = 32;
const MAX_SVG_LENGTH = 1_000_000;
const FORBIDDEN_TAGS = "script, foreignObject, iframe, object, embed";
const ALLOWED_HREF_PREFIXES = ["#", "data:image/"];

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

function isForbiddenAttribute(attribute: Attr): boolean {
  const name = attribute.name.toLowerCase();
  if (name.startsWith("on")) return true;
  if (name !== "href" && name !== "xlink:href") return false;
  const value = attribute.value.trim().toLowerCase();
  return !ALLOWED_HREF_PREFIXES.some((prefix) => value.startsWith(prefix));
}

function sanitizeSvg(svg: Element) {
  svg.querySelectorAll(FORBIDDEN_TAGS).forEach((element) => element.remove());
  [svg, ...Array.from(svg.querySelectorAll("*"))].forEach((element) =>
    Array.from(element.attributes)
      .filter(isForbiddenAttribute)
      .forEach((attribute) => element.removeAttribute(attribute.name)),
  );
}

function readDimension(svg: Element, name: string): number {
  const attribute = svg.getAttribute(name);
  if (attribute === null) return DEFAULT_SVG_SIZE;
  const value = Number.parseFloat(attribute);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_SVG_SIZE;
}

export function parsePastedSvg(text: string): PastedSvg | null {
  if (!looksLikeSvg(text) || text.length > MAX_SVG_LENGTH) return null;
  const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
  const svg = parsed.querySelector("svg");
  if (svg === null || parsed.querySelector("parsererror") !== null) {
    return null;
  }
  sanitizeSvg(svg);
  if (svg.childElementCount === 0) return null;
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
