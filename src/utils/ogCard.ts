import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./seo";

export interface CardRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const CARD_MARGIN = 48;

const FRAME_HEIGHT = 402;

const FRAME_PADDING = 24;

export const OG_CARD_LAYOUT = {
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  margin: CARD_MARGIN,
  frame: {
    x: CARD_MARGIN,
    y: CARD_MARGIN,
    width: OG_IMAGE_WIDTH - CARD_MARGIN * 2,
    height: FRAME_HEIGHT,
  },
  framePadding: FRAME_PADDING,
  frameRadius: 20,
  thumbnailRadius: 12,
  gridStep: 24,
  gridDotRadius: 1.25,
  titleBaseline: 530,
  titleFontSize: 46,
  authorBaseline: 578,
  authorFontSize: 28,
  brandBaseline: 562,
  brandFontSize: 30,
  brandIconSize: 44,
  brandGap: 14,
  brandAreaWidth: 260,
  placeholderIconSize: 64,
  maxThumbnailSide: 8192,
} as const;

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
