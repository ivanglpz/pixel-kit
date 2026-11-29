import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./seo";

export interface CardRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const CARD_MARGIN = 64;

const TEXT_COLUMN_WIDTH = 400;

const CELL_WIDTH = 290;

const CELL_HEIGHT = 200;

export const OG_CARD_LAYOUT = {
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  margin: CARD_MARGIN,
  gridStep: 24,
  gridOffset: 12,
  gridDotRadius: 1.3,
  brandCenterY: 80,
  brandFontSize: 26,
  brandIconSize: 38,
  brandGap: 10,
  textColumnWidth: TEXT_COLUMN_WIDTH,
  footerBaseline: 560,
  footerFontSize: 20,
  selectionLineWidth: 2,
  selectionHandleSize: 12,
  placeholderIconSize: 64,
  maxThumbnailSide: 8192,
  project: {
    stage: { x: 500, y: 110, width: 640, height: 400 },
    titleBaseline: 250,
    titleFontSize: 48,
    titleLineHeight: 56,
    titleMaxLines: 3,
    authorGap: 18,
    authorFontSize: 24,
    cursorInsetX: 150,
    cursorInsetY: 120,
    cursorLabelFontSize: 15,
    cursorLabelHeight: 28,
    cursorLabelPadding: 20,
  },
  organization: {
    avatar: { x: CARD_MARGIN, y: 160, width: 68, height: 68 },
    avatarRadius: 19,
    avatarFontSize: 28,
    nameBaseline: 300,
    nameFontSize: 50,
    descriptionBaseline: 345,
    descriptionFontSize: 22,
    descriptionLineHeight: 32,
    descriptionMaxLines: 3,
    descriptionWidth: 430,
    countFontSize: 20,
    cellLabelFontSize: 15,
    cellLabelGap: 10,
    cells: [
      { x: 560, y: 98, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 880, y: 98, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 560, y: 358, width: CELL_WIDTH, height: CELL_HEIGHT },
      { x: 880, y: 358, width: CELL_WIDTH, height: CELL_HEIGHT },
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

export interface CardPoint {
  readonly x: number;
  readonly y: number;
}

export function gridDots(area: CardRect, step: number): readonly CardPoint[] {
  if (step <= 0) return [];
  const columns = Math.floor(area.width / step) + 1;
  const rows = Math.floor(area.height / step) + 1;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => ({
      x: area.x + column * step,
      y: area.y + row * step,
    })),
  ).flat();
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

export function firstName(fullName: string): string {
  const [first] = fullName.trim().split(/\s+/);
  return first;
}
