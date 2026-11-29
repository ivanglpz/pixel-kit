import type { Image, SKRSContext2D } from "@napi-rs/canvas";
import { fitContain, OG_CARD_LAYOUT, sizeLabel } from "@/utils/ogCard";
import {
  createCard,
  drawBackground,
  drawCardText,
  drawFrameLabel,
  drawPlaceholder,
  drawSelection,
  drawSizeLabel,
  loadThumbnail,
} from "./card-canvas";

export interface ProjectCardInput {
  readonly name: string;
  readonly authorName: string | null;
  readonly organizationName: string | null;
  readonly previewUrl: string;
  readonly badge: string;
  readonly madeWith: string;
  readonly site: string;
}

function drawDesign(
  context: SKRSContext2D,
  thumbnail: Image | null,
  name: string,
): void {
  const { stage } = OG_CARD_LAYOUT.project;
  const fitted = thumbnail === null ? null : fitContain(thumbnail, stage);
  if (thumbnail === null || fitted === null) {
    drawPlaceholder(context, stage);
    drawSelection(context, stage);
    return;
  }
  drawFrameLabel(context, name, fitted);
  context.drawImage(thumbnail, fitted.x, fitted.y, fitted.width, fitted.height);
  drawSelection(context, fitted);
  drawSizeLabel(context, sizeLabel(thumbnail), fitted);
}

export async function renderProjectCard(
  input: ProjectCardInput,
): Promise<Buffer> {
  const thumbnail = await loadThumbnail(input.previewUrl);
  const owner = input.authorName ?? input.organizationName;
  const { canvas, context } = createCard();
  drawBackground(context);
  drawDesign(context, thumbnail, input.name);
  drawCardText(context, {
    badge: input.badge,
    title: input.name,
    byline:
      owner === null
        ? null
        : { initialsOf: owner, primary: owner, secondary: input.madeWith },
    secondaryOnly: input.madeWith,
    site: input.site,
  });
  return canvas.encode("png");
}
