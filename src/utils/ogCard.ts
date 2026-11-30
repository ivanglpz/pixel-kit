import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "@/config/seo";

export interface CardRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const CARD_MARGIN = 64;

const CELL_WIDTH = 250;

const CELL_HEIGHT = 160;

export const OG_CARD_LAYOUT = {
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  margin: CARD_MARGIN,
  logo: { x: CARD_MARGIN, y: 60, size: 48 },
  brandX: 124,
  brandCenterY: 84,
  brandFontSize: 22,
  badge: { y: 176, height: 32, paddingX: 28, fontSize: 13 },
  title: {
    top: 228,
    width: 480,
    fontSize: 60,
    lineHeight: 74,
    maxLines: 2,
  },
  avatar: { x: CARD_MARGIN, y: 424, size: 40, fontSize: 16 },
  byline: {
    x: 116,
    width: 420,
    primaryCenterY: 434,
    primaryFontSize: 19,
    secondaryCenterY: 456,
    secondaryFontSize: 15,
  },
  siteCenterY: 539,
  siteFontSize: 16,
  frameLabelGap: 12,
  frameLabelFontSize: 11,
  selectionLineWidth: 2,
  selectionHandleSize: 10,
  selectionHandleLineWidth: 1.5,
  placeholderLogoSize: 64,
  maxThumbnailSide: 8192,
  project: {
    stage: { x: 660, y: 154, width: 440, height: 320 },
    sizeLabelGap: 12,
    sizeLabelHeight: 22,
    sizeLabelPaddingX: 13,
    sizeLabelRadius: 4,
  },
  organization: {
    cells: [
      { x: 620, y: 130, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 900, y: 130, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 620, y: 350, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 900, y: 350, width: CELL_WIDTH, height: CELL_HEIGHT },
    ],
  },
} as const;

export const OG_CARD_MAX_PROJECTS = OG_CARD_LAYOUT.organization.cells.length;

export function insetRect(rect: CardRect, inset: number): CardRect {
  return {
    x: rect.x + inset,
    y: rect.y + inset,
    width: Math.max(0, rect.width - inset * 2),
    height: Math.max(0, rect.height - inset * 2),
  };
}

export function fitContain(
  source: { readonly width: number; readonly height: number },
  box: CardRect,
): CardRect | null {
  if (source.width <= 0 || source.height <= 0) return null;
  if (box.width <= 0 || box.height <= 0) return null;
  const scale = Math.min(box.width / source.width, box.height / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
}

export function truncateToWidth(
  text: string,
  maxWidth: number,
  measure: (value: string) => number,
): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (measure(clean) <= maxWidth) return clean;
  const chars = Array.from(clean);
  const fits = (count: number) =>
    measure(`${chars.slice(0, count).join("").trimEnd()}…`) <= maxWidth;
  const search = (low: number, high: number): number => {
    if (low >= high) return low;
    const mid = Math.ceil((low + high) / 2);
    return fits(mid) ? search(mid, high) : search(low, mid - 1);
  };
  const count = search(0, chars.length - 1);
  return count === 0 ? "…" : `${chars.slice(0, count).join("").trimEnd()}…`;
}

export function fitCover(
  source: { readonly width: number; readonly height: number },
  box: { readonly width: number; readonly height: number },
): CardRect | null {
  if (source.width <= 0 || source.height <= 0) return null;
  if (box.width <= 0 || box.height <= 0) return null;
  const scale = Math.max(box.width / source.width, box.height / source.height);
  return {
    x: 0,
    y: 0,
    width: Math.min(source.width, box.width / scale),
    height: Math.min(source.height, box.height / scale),
  };
}

export function wrapLines(
  text: string,
  maxWidth: number,
  maxLines: number,
  measure: (value: string) => number,
): readonly string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  if (maxLines <= 0 || words[0] === "") return [];
  const lines = words.reduce<readonly string[]>((acc, word) => {
    const last = acc.at(-1);
    if (last === undefined) return [word];
    const joined = `${last} ${word}`;
    return measure(joined) <= maxWidth
      ? [...acc.slice(0, -1), joined]
      : [...acc, word];
  }, []);
  if (lines.length <= maxLines) {
    return lines.map((line) => truncateToWidth(line, maxWidth, measure));
  }
  const kept = lines.slice(0, maxLines - 1);
  const rest = lines.slice(maxLines - 1).join(" ");
  const fitted = truncateToWidth(rest, maxWidth, measure);
  return [
    ...kept.map((line) => truncateToWidth(line, maxWidth, measure)),
    fitted.endsWith("…") ? fitted : `${fitted}…`,
  ];
}

export function siteHost(siteUrl: string): string {
  return new URL(siteUrl).host;
}

export function sizeLabel(size: {
  readonly width: number;
  readonly height: number;
}): string {
  return `${Math.round(size.width)} × ${Math.round(size.height)}`;
}
