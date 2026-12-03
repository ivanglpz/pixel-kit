export const DEFAULT_SVG_SIZE = 32;
export const MAX_SVG_LENGTH = 1_000_000;

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const FORBIDDEN_TAGS = [
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
] as const;
const HREF_ATTRIBUTES = ["href", "xlink:href"];
const ALLOWED_HREF_PREFIXES = ["#", "data:image/"];
const PIXEL_DIMENSION = /^\s*(\d+(?:\.\d+)?|\.\d+)\s*(?:px)?\s*$/i;
const VIEW_BOX_SEPARATOR = /[\s,]+/;
const SANITIZED = Symbol("sanitized-svg");

export interface SvgSize {
  readonly width: number;
  readonly height: number;
}

export interface SvgSizeAttributes {
  readonly width: string | null;
  readonly height: string | null;
  readonly viewBox: string | null;
}

export interface SanitizedSvg extends SvgSize {
  readonly markup: string;
  readonly [SANITIZED]: true;
}

export type SvgSizeResolver = (attributes: SvgSizeAttributes) => SvgSize;

export function isForbiddenTag(tag: string): boolean {
  return FORBIDDEN_TAGS.some((forbidden) => forbidden === tag.toLowerCase());
}

export function forbiddenElements<Item extends { readonly localName: string }>(
  elements: readonly Item[],
): readonly Item[] {
  return elements.filter((element) => isForbiddenTag(element.localName));
}

export function isForbiddenAttribute(name: string, value: string): boolean {
  const normalizedName = name.toLowerCase();
  if (normalizedName.startsWith("on")) return true;
  if (!HREF_ATTRIBUTES.includes(normalizedName)) return false;
  const normalizedValue = value.trim().toLowerCase();
  return !ALLOWED_HREF_PREFIXES.some((prefix) =>
    normalizedValue.startsWith(prefix),
  );
}

function readPixelDimension(value: string | null): number | null {
  if (value === null) return null;
  const match = PIXEL_DIMENSION.exec(value);
  if (match === null) return null;
  const digits = match[1];
  if (digits === undefined) return null;
  const size = Number.parseFloat(digits);
  return Number.isFinite(size) && size > 0 ? size : null;
}

function readViewBoxSize(viewBox: string | null): SvgSize | null {
  if (viewBox === null) return null;
  const parts = viewBox.trim().split(VIEW_BOX_SEPARATOR).map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  const [, , width, height] = parts;
  if (width === undefined || height === undefined) return null;
  return width > 0 && height > 0 ? { width, height } : null;
}

export function resolveSvgSize({
  width,
  height,
  viewBox,
}: SvgSizeAttributes): SvgSize {
  const explicitWidth = readPixelDimension(width);
  const explicitHeight = readPixelDimension(height);
  const box = readViewBoxSize(viewBox);
  if (explicitWidth !== null && explicitHeight !== null) {
    return { width: explicitWidth, height: explicitHeight };
  }
  if (box === null) {
    return {
      width: explicitWidth ?? explicitHeight ?? DEFAULT_SVG_SIZE,
      height: explicitHeight ?? explicitWidth ?? DEFAULT_SVG_SIZE,
    };
  }
  if (explicitWidth !== null) {
    return {
      width: explicitWidth,
      height: (explicitWidth * box.height) / box.width,
    };
  }
  if (explicitHeight !== null) {
    return {
      width: (explicitHeight * box.width) / box.height,
      height: explicitHeight,
    };
  }
  return box;
}

function removeForbiddenContent(svg: Element) {
  forbiddenElements(Array.from(svg.querySelectorAll("*"))).forEach((element) =>
    element.remove(),
  );
  [svg, ...Array.from(svg.querySelectorAll("*"))].forEach((element) =>
    Array.from(element.attributes)
      .filter((attribute) =>
        isForbiddenAttribute(attribute.name, attribute.value),
      )
      .forEach((attribute) => element.removeAttribute(attribute.name)),
  );
}

export function sanitizeSvgMarkup(
  text: string,
  resolveSize: SvgSizeResolver,
): SanitizedSvg | null {
  if (text.length > MAX_SVG_LENGTH) return null;
  const parsed = new DOMParser().parseFromString(text, "image/svg+xml");
  const svg = parsed.querySelector("svg");
  if (svg === null || parsed.querySelector("parsererror") !== null) {
    return null;
  }
  removeForbiddenContent(svg);
  if (svg.childElementCount === 0) return null;
  const size = resolveSize({
    width: svg.getAttribute("width"),
    height: svg.getAttribute("height"),
    viewBox: svg.getAttribute("viewBox"),
  });
  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("width", String(size.width));
  svg.setAttribute("height", String(size.height));
  return {
    [SANITIZED]: true,
    markup: new XMLSerializer().serializeToString(svg),
    ...size,
  };
}
