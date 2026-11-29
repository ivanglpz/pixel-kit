import { readFileSync } from "node:fs";
import { join } from "node:path";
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
import { hasProjectPreview } from "@/utils/projectList";
import {
  fitCover,
  gridDots,
  OG_CARD_LAYOUT,
  type CardRect,
} from "@/utils/ogCard";
import { SITE_NAME } from "@/utils/seo";

const CARD_FONT_FAMILY = "Inter";

const CARD_FONT_FACES = [
  { family: CARD_FONT_FAMILY, weight: 400 },
  { family: CARD_FONT_FAMILY, weight: 500 },
  { family: CARD_FONT_FAMILY, weight: 600 },
  { family: CARD_FONT_FAMILY, weight: 700 },
] as const;

const BRAND_ICON_FILE = "icon-pixel-kit.png";

const THUMBNAIL_DOWNLOAD = {
  timeoutMs: 4000,
  maxBytes: 8 * 1024 * 1024,
  maxRedirects: 3,
} as const;

export const CARD_COLORS = {
  background: "#1c1c21",
  gridDot: "rgba(255, 255, 255, 0.08)",
  surface: "#26262c",
  surfaceBorder: "rgba(255, 255, 255, 0.08)",
  shadow: "rgba(0, 0, 0, 0.5)",
  selection: "#5b8cff",
  handle: "#ffffff",
  cursor: "#f472b6",
  onAccent: "#ffffff",
  title: "#fafafa",
  muted: "#a1a1aa",
  faint: "#71717a",
} as const;

const SHADOW_BLUR = 40;

const SHADOW_OFFSET_Y = 14;

const brandIconState: { icon: Promise<Image | null> | null } = { icon: null };

function publicFilePath(file: string): string {
  return join(process.cwd(), "public", file);
}

export function loadBrandIcon(): Promise<Image | null> {
  if (brandIconState.icon !== null) return brandIconState.icon;
  const icon = Promise.resolve()
    .then(() => loadImage(readFileSync(publicFilePath(BRAND_ICON_FILE))))
    .catch(() => {
      brandIconState.icon = null;
      return null;
    });
  brandIconState.icon = icon;
  return icon;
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

export function roundedRectPath(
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
  context.fillStyle = CARD_COLORS.gridDot;
  gridDots(
    {
      x: OG_CARD_LAYOUT.gridOffset,
      y: OG_CARD_LAYOUT.gridOffset,
      width: OG_CARD_LAYOUT.width,
      height: OG_CARD_LAYOUT.height,
    },
    OG_CARD_LAYOUT.gridStep,
  ).forEach((dot) => {
    context.beginPath();
    context.arc(dot.x, dot.y, OG_CARD_LAYOUT.gridDotRadius, 0, Math.PI * 2);
    context.fill();
  });
}

export function drawBrand(context: SKRSContext2D, icon: Image | null): void {
  const { margin, brandCenterY, brandFontSize, brandIconSize, brandGap } =
    OG_CARD_LAYOUT;
  const textX = icon === null ? margin : margin + brandIconSize + brandGap;
  if (icon !== null) {
    context.drawImage(
      icon,
      margin,
      brandCenterY - brandIconSize / 2,
      brandIconSize,
      brandIconSize,
    );
  }
  context.font = cardFont(700, brandFontSize);
  context.fillStyle = CARD_COLORS.title;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(SITE_NAME, textX, brandCenterY + 1);
}

export function drawShadowedSurface(
  context: SKRSContext2D,
  rect: CardRect,
): void {
  context.save();
  context.shadowColor = CARD_COLORS.shadow;
  context.shadowBlur = SHADOW_BLUR;
  context.shadowOffsetY = SHADOW_OFFSET_Y;
  context.fillStyle = CARD_COLORS.surface;
  context.fillRect(rect.x, rect.y, rect.width, rect.height);
  context.restore();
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

export function drawPlaceholder(
  context: SKRSContext2D,
  rect: CardRect,
  icon: Image | null,
): void {
  context.strokeStyle = CARD_COLORS.surfaceBorder;
  context.lineWidth = 1;
  context.strokeRect(rect.x, rect.y, rect.width, rect.height);
  if (icon === null) return;
  const size = Math.min(
    OG_CARD_LAYOUT.placeholderIconSize,
    rect.width / 2,
    rect.height / 2,
  );
  context.globalAlpha = 0.5;
  context.drawImage(
    icon,
    rect.x + (rect.width - size) / 2,
    rect.y + (rect.height - size) / 2,
    size,
    size,
  );
  context.globalAlpha = 1;
}

export function drawSelection(context: SKRSContext2D, rect: CardRect): void {
  const { selectionLineWidth, selectionHandleSize } = OG_CARD_LAYOUT;
  const half = selectionHandleSize / 2;
  context.strokeStyle = CARD_COLORS.selection;
  context.lineWidth = selectionLineWidth;
  context.strokeRect(rect.x, rect.y, rect.width, rect.height);
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x, y: rect.y + rect.height },
    { x: rect.x + rect.width, y: rect.y + rect.height },
  ];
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
