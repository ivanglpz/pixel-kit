import type { Image, SKRSContext2D } from "@napi-rs/canvas";
import {
  firstName,
  fitContain,
  OG_CARD_LAYOUT,
  truncateToWidth,
  wrapLines,
  type CardRect,
} from "@/utils/ogCard";
import {
  CARD_COLORS,
  cardFont,
  createCard,
  drawBackground,
  drawBrand,
  drawPlaceholder,
  drawSelection,
  drawShadowedSurface,
  loadBrandIcon,
  loadThumbnail,
  roundedRectPath,
} from "./card-canvas";

export interface ProjectCardInput {
  readonly name: string;
  readonly authorName: string | null;
  readonly organizationName: string | null;
  readonly previewUrl: string;
}

function drawDesign(
  context: SKRSContext2D,
  thumbnail: Image | null,
  icon: Image | null,
): CardRect {
  const { stage } = OG_CARD_LAYOUT.project;
  const fitted = thumbnail === null ? null : fitContain(thumbnail, stage);
  const rect = fitted === null ? stage : fitted;
  drawShadowedSurface(context, rect);
  if (thumbnail === null || fitted === null) {
    drawPlaceholder(context, rect, icon);
  } else {
    context.drawImage(thumbnail, rect.x, rect.y, rect.width, rect.height);
  }
  drawSelection(context, rect);
  return rect;
}

function drawCursor(
  context: SKRSContext2D,
  design: CardRect,
  label: string,
): void {
  const {
    cursorInsetX,
    cursorInsetY,
    cursorLabelFontSize,
    cursorLabelHeight,
    cursorLabelPadding,
  } = OG_CARD_LAYOUT.project;
  const x = design.x + Math.max(design.width - cursorInsetX, design.width / 2);
  const y =
    design.y + Math.max(design.height - cursorInsetY, design.height / 2);
  context.fillStyle = CARD_COLORS.cursor;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(x, y + 30);
  context.lineTo(x + 9, y + 22);
  context.lineTo(x + 20, y + 42);
  context.lineTo(x + 26, y + 39);
  context.lineTo(x + 16, y + 19);
  context.lineTo(x + 28, y + 18);
  context.closePath();
  context.fill();
  context.font = cardFont(600, cursorLabelFontSize);
  const labelWidth = context.measureText(label).width + cursorLabelPadding * 2;
  roundedRectPath(
    context,
    { x: x + 24, y: y + 40, width: labelWidth, height: cursorLabelHeight },
    cursorLabelHeight / 2,
  );
  context.fill();
  context.fillStyle = CARD_COLORS.onAccent;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(
    label,
    x + 24 + cursorLabelPadding,
    y + 40 + cursorLabelHeight / 2,
  );
}

function drawText(context: SKRSContext2D, input: ProjectCardInput): void {
  const { margin, textColumnWidth, footerBaseline, footerFontSize } =
    OG_CARD_LAYOUT;
  const {
    titleBaseline,
    titleFontSize,
    titleLineHeight,
    titleMaxLines,
    authorGap,
    authorFontSize,
  } = OG_CARD_LAYOUT.project;
  const measure = (value: string) => context.measureText(value).width;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";

  context.font = cardFont(700, titleFontSize);
  context.fillStyle = CARD_COLORS.title;
  const lines = wrapLines(input.name, textColumnWidth, titleMaxLines, measure);
  lines.forEach((line, index) => {
    context.fillText(line, margin, titleBaseline + index * titleLineHeight);
  });

  if (input.authorName !== null) {
    context.font = cardFont(400, authorFontSize);
    context.fillStyle = CARD_COLORS.muted;
    context.fillText(
      truncateToWidth(input.authorName, textColumnWidth, measure),
      margin,
      titleBaseline + lines.length * titleLineHeight + authorGap,
    );
  }

  if (input.organizationName === null) return;
  context.font = cardFont(500, footerFontSize);
  context.fillStyle = CARD_COLORS.faint;
  context.fillText(
    truncateToWidth(input.organizationName, textColumnWidth, measure),
    margin,
    footerBaseline,
  );
}

export async function renderProjectCard(
  input: ProjectCardInput,
): Promise<Buffer> {
  const [thumbnail, icon] = await Promise.all([
    loadThumbnail(input.previewUrl),
    loadBrandIcon(),
  ]);
  const { canvas, context } = createCard();
  drawBackground(context);
  const design = drawDesign(context, thumbnail, icon);
  if (input.authorName !== null) {
    drawCursor(context, design, firstName(input.authorName));
  }
  drawBrand(context, icon);
  drawText(context, input);
  return canvas.encode("png");
}
