import { loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { OG_CARD_LAYOUT, OG_CARD_MAX_PROJECTS } from "@/utils/ogCard";
import {
  createCard,
  drawBackground,
  drawCardText,
  drawFrameLabel,
  drawImageCover,
  drawPlaceholder,
  drawSelection,
} from "./card-canvas";

export interface SiteCardDesign {
  readonly name: string;
  readonly imagePath: string;
}

export interface SiteCardInput {
  readonly badge: string;
  readonly title: string;
  readonly tagline: string;
  readonly designs: readonly SiteCardDesign[];
  readonly site: string;
}

interface LoadedDesign {
  readonly name: string;
  readonly image: Image | null;
}

async function loadLocalImage(path: string): Promise<Image | null> {
  try {
    return await loadImage(path);
  } catch {
    return null;
  }
}

async function loadDesigns(
  designs: readonly SiteCardDesign[],
): Promise<readonly LoadedDesign[]> {
  return Promise.all(
    designs.slice(0, OG_CARD_MAX_PROJECTS).map(async (design) => ({
      name: design.name,
      image: await loadLocalImage(design.imagePath),
    })),
  );
}

function drawCells(
  context: SKRSContext2D,
  designs: readonly LoadedDesign[],
): void {
  OG_CARD_LAYOUT.organization.cells.forEach((cell, index) => {
    const design = designs.at(index);
    if (design === undefined || design.image === null) {
      drawPlaceholder(context, cell);
    } else {
      drawImageCover(context, design.image, cell);
    }
    if (design === undefined) return;
    drawFrameLabel(context, design.name, cell);
    if (index === 0) drawSelection(context, cell);
  });
}

export async function renderSiteCard(input: SiteCardInput): Promise<Buffer> {
  const designs = await loadDesigns(input.designs);
  const { canvas, context } = createCard();
  drawBackground(context);
  drawCells(context, designs);
  drawCardText(context, {
    badge: input.badge,
    title: input.title,
    byline: null,
    secondaryOnly: input.tagline,
    site: input.site,
  });
  return canvas.encode("png");
}
