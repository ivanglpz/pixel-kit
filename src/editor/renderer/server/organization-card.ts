import type { Image, SKRSContext2D } from "@napi-rs/canvas";
import { OG_CARD_LAYOUT, OG_CARD_MAX_PROJECTS } from "@/utils/ogCard";
import {
  createCard,
  drawBackground,
  drawCardText,
  drawFrameLabel,
  drawImageCover,
  drawPlaceholder,
  drawSelection,
  loadThumbnail,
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
  readonly badge: string;
  readonly madeWith: string;
  readonly site: string;
}

interface LoadedProject {
  readonly name: string;
  readonly thumbnail: Image | null;
}

function drawCells(
  context: SKRSContext2D,
  projects: readonly LoadedProject[],
): void {
  OG_CARD_LAYOUT.organization.cells.forEach((cell, index) => {
    const project = projects.at(index);
    if (project === undefined || project.thumbnail === null) {
      drawPlaceholder(context, cell);
    } else {
      drawImageCover(context, project.thumbnail, cell);
    }
    if (project === undefined) return;
    drawFrameLabel(context, project.name, cell);
    if (index === 0) drawSelection(context, cell);
  });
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
  const projects = await loadProjects(input.projects);
  const description = input.description.trim();
  const { canvas, context } = createCard();
  drawBackground(context);
  drawCells(context, projects);
  drawCardText(context, {
    badge: input.badge,
    title: input.name,
    byline: {
      initialsOf: input.name,
      primary: input.countLabel,
      secondary: description === "" ? input.madeWith : description,
    },
    secondaryOnly: input.madeWith,
    site: input.site,
  });
  return canvas.encode("png");
}
