import type { Image, SKRSContext2D } from "@napi-rs/canvas";
import { getInitials } from "@/utils/initials";
import {
  OG_CARD_LAYOUT,
  OG_CARD_MAX_PROJECTS,
  truncateToWidth,
  wrapLines,
} from "@/utils/ogCard";
import {
  CARD_COLORS,
  cardFont,
  createCard,
  drawBackground,
  drawBrand,
  drawImageCover,
  drawPlaceholder,
  drawSelection,
  drawShadowedSurface,
  loadBrandIcon,
  loadThumbnail,
  roundedRectPath,
} from "./card-canvas";

export interface OrganizationCardProject {
  readonly name: string;
  readonly previewUrl: string;
}

export interface OrganizationCardInput {
  readonly name: string;
  readonly description: string;
  readonly countLabel: string;
  readonly projects: readonly OrganizationCardProject[];
}

interface LoadedProject {
  readonly name: string;
  readonly thumbnail: Image | null;
}

function drawCells(
  context: SKRSContext2D,
  projects: readonly LoadedProject[],
  icon: Image | null,
): void {
  const { cells, cellLabelFontSize, cellLabelGap } =
    OG_CARD_LAYOUT.organization;
  const measure = (value: string) => context.measureText(value).width;
  cells.forEach((cell, index) => {
    const project = projects.at(index);
    drawShadowedSurface(context, cell);
    if (project === undefined || project.thumbnail === null) {
      drawPlaceholder(context, cell, icon);
    } else {
      drawImageCover(context, project.thumbnail, cell);
    }
    if (project !== undefined) {
      context.font = cardFont(500, cellLabelFontSize);
      context.fillStyle = CARD_COLORS.muted;
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillText(
        truncateToWidth(project.name, cell.width, measure),
        cell.x,
        cell.y - cellLabelGap,
      );
    }
    if (index === 0 && project !== undefined) drawSelection(context, cell);
  });
}

function drawAvatar(context: SKRSContext2D, name: string): void {
  const { avatar, avatarRadius, avatarFontSize } = OG_CARD_LAYOUT.organization;
  roundedRectPath(context, avatar, avatarRadius);
  context.fillStyle = CARD_COLORS.selection;
  context.fill();
  context.font = cardFont(700, avatarFontSize);
  context.fillStyle = CARD_COLORS.onAccent;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    getInitials(name),
    avatar.x + avatar.width / 2,
    avatar.y + avatar.height / 2 + 1,
  );
}

function drawText(context: SKRSContext2D, input: OrganizationCardInput): void {
  const { margin, footerBaseline } = OG_CARD_LAYOUT;
  const {
    nameBaseline,
    nameFontSize,
    descriptionBaseline,
    descriptionFontSize,
    descriptionLineHeight,
    descriptionMaxLines,
    descriptionWidth,
    countFontSize,
  } = OG_CARD_LAYOUT.organization;
  const measure = (value: string) => context.measureText(value).width;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";

  context.font = cardFont(700, nameFontSize);
  context.fillStyle = CARD_COLORS.title;
  context.fillText(
    truncateToWidth(input.name, descriptionWidth, measure),
    margin,
    nameBaseline,
  );

  context.font = cardFont(400, descriptionFontSize);
  context.fillStyle = CARD_COLORS.muted;
  wrapLines(
    input.description,
    descriptionWidth,
    descriptionMaxLines,
    measure,
  ).forEach((line, index) => {
    context.fillText(
      line,
      margin,
      descriptionBaseline + index * descriptionLineHeight,
    );
  });

  context.font = cardFont(600, countFontSize);
  context.fillStyle = CARD_COLORS.title;
  context.fillText(input.countLabel, margin, footerBaseline);
}

async function loadProjects(
  projects: readonly OrganizationCardProject[],
): Promise<readonly LoadedProject[]> {
  return Promise.all(
    projects.slice(0, OG_CARD_MAX_PROJECTS).map(async (project) => ({
      name: project.name,
      thumbnail: await loadThumbnail(project.previewUrl),
    })),
  );
}

export async function renderOrganizationCard(
  input: OrganizationCardInput,
): Promise<Buffer> {
  const [projects, icon] = await Promise.all([
    loadProjects(input.projects),
    loadBrandIcon(),
  ]);
  const { canvas, context } = createCard();
  drawBackground(context);
  drawCells(context, projects, icon);
  drawBrand(context, icon);
  drawAvatar(context, input.name);
  drawText(context, input);
  return canvas.encode("png");
}
