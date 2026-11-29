import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createCanvas,
  loadImage,
  type Image,
  type SKRSContext2D,
} from "@napi-rs/canvas";
import { downloadImage } from "./fetch-image";
import { registerServerFonts } from "./fonts";
import { checkImageBytes } from "./image-header";
import { hasProjectPreview } from "@/utils/projectList";
import {
  fitContain,
  gridDots,
  insetRect,
  OG_CARD_LAYOUT,
  truncateToWidth,
  type CardRect,
} from "@/utils/ogCard";
import { SITE_NAME } from "@/utils/seo";

const CARD_FONT_FAMILY = "Inter";

const CARD_FONT_FACES = [
  { family: CARD_FONT_FAMILY, weight: 400 },
  { family: CARD_FONT_FAMILY, weight: 600 },
  { family: CARD_FONT_FAMILY, weight: 700 },
] as const;

const BRAND_ICON_FILE = "icon-pixel-kit.png";

const THUMBNAIL_DOWNLOAD = {
  timeoutMs: 4000,
  maxBytes: 8 * 1024 * 1024,
  maxRedirects: 3,
} as const;

const COLORS = {
  background: "#0b0b0f",
  gridDot: "rgba(255, 255, 255, 0.07)",
  frame: "#16161b",
  frameBorder: "rgba(255, 255, 255, 0.08)",
  thumbnailShadow: "rgba(0, 0, 0, 0.45)",
  title: "#fafafa",
  author: "#a1a1aa",
  brand: "#fafafa",
} as const;

const SHADOW_BLUR = 32;

const SHADOW_OFFSET_Y = 12;

const brandIconState: { icon: Promise<Image | null> | null } = { icon: null };

export interface ProjectCardInput {
  readonly name: string;
  readonly authorName: string | null;
  readonly previewUrl: string;
}

function publicFilePath(file: string): string {
  return join(process.cwd(), "public", file);
}

function loadBrandIcon(): Promise<Image | null> {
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

async function loadThumbnail(previewUrl: string): Promise<Image | null> {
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

function font(weight: number, size: number): string {
  return `${weight} ${size}px ${CARD_FONT_FAMILY}`;
}

function roundedRectPath(
  context: SKRSContext2D,
  rect: CardRect,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
}

function drawBackground(context: SKRSContext2D): void {
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, OG_CARD_LAYOUT.width, OG_CARD_LAYOUT.height);
  context.fillStyle = COLORS.gridDot;
  gridDots(
    { x: 0, y: 0, width: OG_CARD_LAYOUT.width, height: OG_CARD_LAYOUT.height },
    OG_CARD_LAYOUT.gridStep,
  ).forEach((dot) => {
    context.beginPath();
    context.arc(dot.x, dot.y, OG_CARD_LAYOUT.gridDotRadius, 0, Math.PI * 2);
    context.fill();
  });
}

function drawFrame(context: SKRSContext2D): void {
  roundedRectPath(context, OG_CARD_LAYOUT.frame, OG_CARD_LAYOUT.frameRadius);
  context.fillStyle = COLORS.frame;
  context.fill();
  context.strokeStyle = COLORS.frameBorder;
  context.lineWidth = 1;
  context.stroke();
}

function drawThumbnail(context: SKRSContext2D, thumbnail: Image): void {
  const target = fitContain(
    thumbnail,
    insetRect(OG_CARD_LAYOUT.frame, OG_CARD_LAYOUT.framePadding),
  );
  if (target === null) return;
  context.save();
  context.shadowColor = COLORS.thumbnailShadow;
  context.shadowBlur = SHADOW_BLUR;
  context.shadowOffsetY = SHADOW_OFFSET_Y;
  roundedRectPath(context, target, OG_CARD_LAYOUT.thumbnailRadius);
  context.fillStyle = COLORS.frame;
  context.fill();
  context.restore();
  context.save();
  roundedRectPath(context, target, OG_CARD_LAYOUT.thumbnailRadius);
  context.clip();
  context.drawImage(thumbnail, target.x, target.y, target.width, target.height);
  context.restore();
}

function drawPlaceholder(context: SKRSContext2D, icon: Image | null): void {
  if (icon === null) return;
  const size = OG_CARD_LAYOUT.placeholderIconSize;
  const { frame } = OG_CARD_LAYOUT;
  context.drawImage(
    icon,
    frame.x + (frame.width - size) / 2,
    frame.y + (frame.height - size) / 2,
    size,
    size,
  );
}

function drawBrand(context: SKRSContext2D, icon: Image | null): void {
  const { frame, brandBaseline, brandFontSize, brandIconSize, brandGap } =
    OG_CARD_LAYOUT;
  const right = frame.x + frame.width;
  context.font = font(700, brandFontSize);
  context.fillStyle = COLORS.brand;
  context.textAlign = "right";
  context.textBaseline = "alphabetic";
  context.fillText(SITE_NAME, right, brandBaseline);
  if (icon === null) return;
  const textWidth = context.measureText(SITE_NAME).width;
  const iconX = right - textWidth - brandGap - brandIconSize;
  const iconY = brandBaseline - brandFontSize / 2 - brandIconSize / 2 + 4;
  context.drawImage(icon, iconX, iconY, brandIconSize, brandIconSize);
}

function drawText(context: SKRSContext2D, input: ProjectCardInput): void {
  const { frame, brandAreaWidth } = OG_CARD_LAYOUT;
  const maxWidth = frame.width - brandAreaWidth;
  const measure = (value: string) => context.measureText(value).width;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";

  context.font = font(600, OG_CARD_LAYOUT.titleFontSize);
  context.fillStyle = COLORS.title;
  context.fillText(
    truncateToWidth(input.name, maxWidth, measure),
    frame.x,
    OG_CARD_LAYOUT.titleBaseline,
  );

  if (input.authorName === null) return;
  context.font = font(400, OG_CARD_LAYOUT.authorFontSize);
  context.fillStyle = COLORS.author;
  context.fillText(
    truncateToWidth(input.authorName, maxWidth, measure),
    frame.x,
    OG_CARD_LAYOUT.authorBaseline,
  );
}

export async function renderProjectCard(
  input: ProjectCardInput,
): Promise<Buffer> {
  registerServerFonts(CARD_FONT_FACES);
  const [thumbnail, icon] = await Promise.all([
    loadThumbnail(input.previewUrl),
    loadBrandIcon(),
  ]);
  const canvas = createCanvas(OG_CARD_LAYOUT.width, OG_CARD_LAYOUT.height);
  const context = canvas.getContext("2d");
  drawBackground(context);
  drawFrame(context);
  if (thumbnail === null) drawPlaceholder(context, icon);
  else drawThumbnail(context, thumbnail);
  drawText(context, input);
  drawBrand(context, icon);
  return canvas.encode("png");
}
