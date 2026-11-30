import {
  createCanvas,
  loadImage,
  type Canvas,
  type Image,
  type SKRSContext2D,
} from "@napi-rs/canvas";
import { downloadImage } from "./fetch-image";
import { registerServerFonts } from "./fonts";
import { checkImageBytes } from "./image-header";
import { getInitials } from "@/utils/initials";
import { hasProjectPreview } from "@/domain/project-list";
import {
  fitCover,
  OG_CARD_LAYOUT,
  truncateToWidth,
  wrapLines,
  type CardRect,
} from "@/utils/ogCard";
import { SITE_NAME } from "@/config/seo";

const CARD_FONT_FAMILY = "Inter";

const CARD_FONT_FACES = [
  { family: CARD_FONT_FAMILY, weight: 400 },
  { family: CARD_FONT_FAMILY, weight: 500 },
  { family: CARD_FONT_FAMILY, weight: 600 },
  { family: CARD_FONT_FAMILY, weight: 700 },
] as const;

const THUMBNAIL_DOWNLOAD = {
  timeoutMs: 4000,
  maxBytes: 8 * 1024 * 1024,
  maxRedirects: 3,
} as const;

export const CARD_COLORS = {
  background: "#000000",
  logoTile: "#151414",
  logoPixel: "#ffffff",
  placeholderBorder: "rgba(255, 255, 255, 0.08)",
  accent: "#51a2ff",
  accentSoft: "rgba(81, 162, 255, 0.18)",
  onAccent: "#050505",
  handle: "#ffffff",
  title: "#fafafa",
  muted: "#a1a1aa",
  faint: "#71717a",
} as const;

const LOGO_UNIT = 48;

const LOGO_PIXELS: readonly CardRect[] = [
  { x: 8.8, y: 8.8, width: 30.4, height: 4 },
  { x: 35.2, y: 12.8, width: 4, height: 8.8 },
  { x: 8.8, y: 12.8, width: 4, height: 22.4 },
  { x: 8.8, y: 35.2, width: 12.8, height: 4 },
  { x: 26.4, y: 26.4, width: 12.8, height: 4 },
  { x: 26.4, y: 30.4, width: 8.8, height: 4.8 },
  { x: 26.4, y: 35.2, width: 4, height: 4 },
  { x: 35.2, y: 35.2, width: 4, height: 4 },
];

export interface CardByline {
  readonly initialsOf: string;
  readonly primary: string;
  readonly secondary: string;
}

export interface CardText {
  readonly badge: string;
  readonly title: string;
  readonly byline: CardByline | null;
  readonly secondaryOnly: string;
  readonly site: string;
}

export async function loadThumbnail(previewUrl: string): Promise<Image | null> {
  if (!hasProjectPreview(previewUrl)) return null;
  try {
    const download = await downloadImage(previewUrl, THUMBNAIL_DOWNLOAD);
    if (download.kind !== "ok") return null;
    const check = checkImageBytes(
      download.contentType,
      download.bytes,
      OG_CARD_LAYOUT.maxThumbnailSide,
    );
    if (check.kind === "failed") return null;
    return await loadImage(download.bytes);
  } catch {
    return null;
  }
}

export function cardFont(weight: number, size: number): string {
  return `${weight} ${size}px ${CARD_FONT_FAMILY}`;
}

export function createCard(): {
  readonly canvas: Canvas;
  readonly context: SKRSContext2D;
} {
  registerServerFonts(CARD_FONT_FACES);
  const canvas = createCanvas(OG_CARD_LAYOUT.width, OG_CARD_LAYOUT.height);
  return { canvas, context: canvas.getContext("2d") };
}

function roundedRectPath(
  context: SKRSContext2D,
  rect: CardRect,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
}

export function drawBackground(context: SKRSContext2D): void {
  context.fillStyle = CARD_COLORS.background;
  context.fillRect(0, 0, OG_CARD_LAYOUT.width, OG_CARD_LAYOUT.height);
}

export function drawLogo(
  context: SKRSContext2D,
  x: number,
  y: number,
  size: number,
): void {
  const scale = size / LOGO_UNIT;
  context.fillStyle = CARD_COLORS.logoTile;
  context.fillRect(x, y, size, size);
  context.fillStyle = CARD_COLORS.logoPixel;
  LOGO_PIXELS.forEach((pixel) => {
    context.fillRect(
      x + pixel.x * scale,
      y + pixel.y * scale,
      pixel.width * scale,
      pixel.height * scale,
    );
  });
}

function drawBrand(context: SKRSContext2D): void {
  const { logo, brandX, brandCenterY, brandFontSize } = OG_CARD_LAYOUT;
  drawLogo(context, logo.x, logo.y, logo.size);
  context.font = cardFont(700, brandFontSize);
  context.fillStyle = CARD_COLORS.title;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(SITE_NAME, brandX, brandCenterY);
}

function drawBadge(context: SKRSContext2D, text: string): void {
  const { margin, badge } = OG_CARD_LAYOUT;
  const label = text.toUpperCase();
  context.font = cardFont(700, badge.fontSize);
  const width = context.measureText(label).width + badge.paddingX * 2;
  roundedRectPath(
    context,
    { x: margin, y: badge.y, width, height: badge.height },
    badge.height / 2,
  );
  context.fillStyle = CARD_COLORS.accentSoft;
  context.fill();
  context.fillStyle = CARD_COLORS.accent;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, margin + width / 2, badge.y + badge.height / 2);
}

function drawTitle(context: SKRSContext2D, title: string): void {
  const { margin } = OG_CARD_LAYOUT;
  const { top, width, fontSize, lineHeight, maxLines } = OG_CARD_LAYOUT.title;
  const measure = (value: string) => context.measureText(value).width;
  context.font = cardFont(700, fontSize);
  context.fillStyle = CARD_COLORS.title;
  context.textAlign = "left";
  context.textBaseline = "middle";
  wrapLines(title, width, maxLines, measure).forEach((line, index) => {
    context.fillText(line, margin, top + lineHeight / 2 + index * lineHeight);
  });
}

function drawAvatar(context: SKRSContext2D, name: string): void {
  const { avatar } = OG_CARD_LAYOUT;
  const radius = avatar.size / 2;
  context.beginPath();
  context.arc(avatar.x + radius, avatar.y + radius, radius, 0, Math.PI * 2);
  context.fillStyle = CARD_COLORS.accentSoft;
  context.fill();
  context.font = cardFont(700, avatar.fontSize);
  context.fillStyle = CARD_COLORS.accent;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(getInitials(name), avatar.x + radius, avatar.y + radius + 1);
}

function drawBylineLine(
  context: SKRSContext2D,
  text: string,
  options: {
    readonly x: number;
    readonly centerY: number;
    readonly weight: number;
    readonly size: number;
    readonly color: string;
  },
): void {
  const measure = (value: string) => context.measureText(value).width;
  context.font = cardFont(options.weight, options.size);
  context.fillStyle = options.color;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(
    truncateToWidth(text, OG_CARD_LAYOUT.byline.width, measure),
    options.x,
    options.centerY,
  );
}

function drawByline(
  context: SKRSContext2D,
  byline: CardByline | null,
  secondaryOnly: string,
): void {
  const { margin } = OG_CARD_LAYOUT;
  const {
    x,
    primaryCenterY,
    primaryFontSize,
    secondaryCenterY,
    secondaryFontSize,
  } = OG_CARD_LAYOUT.byline;
  if (byline === null) {
    drawBylineLine(context, secondaryOnly, {
      x: margin,
      centerY: primaryCenterY,
      weight: 400,
      size: secondaryFontSize,
      color: CARD_COLORS.muted,
    });
    return;
  }
  drawAvatar(context, byline.initialsOf);
  drawBylineLine(context, byline.primary, {
    x,
    centerY: primaryCenterY,
    weight: 600,
    size: primaryFontSize,
    color: CARD_COLORS.title,
  });
  drawBylineLine(context, byline.secondary, {
    x,
    centerY: secondaryCenterY,
    weight: 400,
    size: secondaryFontSize,
    color: CARD_COLORS.muted,
  });
}

function drawSite(context: SKRSContext2D, site: string): void {
  const { margin, siteCenterY, siteFontSize } = OG_CARD_LAYOUT;
  context.font = cardFont(500, siteFontSize);
  context.fillStyle = CARD_COLORS.faint;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(site, margin, siteCenterY);
}

export function drawCardText(context: SKRSContext2D, text: CardText): void {
  drawBrand(context);
  drawBadge(context, text.badge);
  drawTitle(context, text.title);
  drawByline(context, text.byline, text.secondaryOnly);
  drawSite(context, text.site);
}

export function drawFrameLabel(
  context: SKRSContext2D,
  label: string,
  rect: CardRect,
): void {
  const { frameLabelGap, frameLabelFontSize } = OG_CARD_LAYOUT;
  const measure = (value: string) => context.measureText(value).width;
  context.font = cardFont(500, frameLabelFontSize);
  context.fillStyle = CARD_COLORS.muted;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(
    truncateToWidth(label, rect.width, measure),
    rect.x,
    rect.y - frameLabelGap,
  );
}

export function drawImageCover(
  context: SKRSContext2D,
  image: Image,
  rect: CardRect,
): void {
  const crop = fitCover(image, rect);
  if (crop === null) return;
  context.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
  );
}

export function drawPlaceholder(context: SKRSContext2D, rect: CardRect): void {
  context.fillStyle = CARD_COLORS.logoTile;
  context.fillRect(rect.x, rect.y, rect.width, rect.height);
  context.strokeStyle = CARD_COLORS.placeholderBorder;
  context.lineWidth = 1;
  context.strokeRect(rect.x, rect.y, rect.width, rect.height);
  const size = Math.min(
    OG_CARD_LAYOUT.placeholderLogoSize,
    rect.width / 2,
    rect.height / 2,
  );
  drawLogo(
    context,
    rect.x + (rect.width - size) / 2,
    rect.y + (rect.height - size) / 2,
    size,
  );
}

export function drawSelection(context: SKRSContext2D, rect: CardRect): void {
  const { selectionLineWidth, selectionHandleSize, selectionHandleLineWidth } =
    OG_CARD_LAYOUT;
  const half = selectionHandleSize / 2;
  context.strokeStyle = CARD_COLORS.accent;
  context.lineWidth = selectionLineWidth;
  context.strokeRect(rect.x, rect.y, rect.width, rect.height);
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x, y: rect.y + rect.height },
    { x: rect.x + rect.width, y: rect.y + rect.height },
  ];
  context.lineWidth = selectionHandleLineWidth;
  corners.forEach((corner) => {
    context.fillStyle = CARD_COLORS.handle;
    context.fillRect(
      corner.x - half,
      corner.y - half,
      selectionHandleSize,
      selectionHandleSize,
    );
    context.strokeRect(
      corner.x - half,
      corner.y - half,
      selectionHandleSize,
      selectionHandleSize,
    );
  });
}

export function drawSizeLabel(
  context: SKRSContext2D,
  label: string,
  rect: CardRect,
): void {
  const { sizeLabelGap, sizeLabelHeight, sizeLabelPaddingX, sizeLabelRadius } =
    OG_CARD_LAYOUT.project;
  context.font = cardFont(600, OG_CARD_LAYOUT.frameLabelFontSize);
  const width = context.measureText(label).width + sizeLabelPaddingX * 2;
  const x = rect.x + (rect.width - width) / 2;
  const y = rect.y + rect.height + sizeLabelGap;
  roundedRectPath(
    context,
    { x, y, width, height: sizeLabelHeight },
    sizeLabelRadius,
  );
  context.fillStyle = CARD_COLORS.accent;
  context.fill();
  context.fillStyle = CARD_COLORS.onAccent;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, x + width / 2, y + sizeLabelHeight / 2);
}
