import { getCurrentPage, type PageState } from "../document";
import {
  buildSpatialIndex,
  hitTest,
  type SpatialIndex,
} from "../spatial-index";
import type { EditorCore } from "../session";
import type { PointerInput } from "./input";
import { rectFromPoints } from "./rect";
import {
  pickRootsInRect,
  resolveClickSelection,
  resolveMarqueeSelection,
} from "./selection";
import { IDLE_INTERACTION } from "./types";

const MIN_MARQUEE_PIXELS = 3;

export interface InputController {
  readonly pointerDown: (input: PointerInput) => boolean;
  readonly pointerMove: (input: PointerInput) => void;
  readonly pointerUp: (input: PointerInput) => void;
  readonly cancel: () => void;
}

export function createInputController(core: EditorCore): InputController {
  const indexes = new WeakMap<PageState["nodes"], SpatialIndex>();

  const indexFor = (page: PageState): SpatialIndex => {
    const cached = indexes.get(page.nodes) ?? null;
    if (cached !== null) return cached;
    const built = buildSpatialIndex(page);
    indexes.set(page.nodes, built);
    return built;
  };

  const pointerDown = (input: PointerInput): boolean => {
    const { doc, selectedIds, tool } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null || tool !== "MOVE") return false;

    const hitId = hitTest(indexFor(page), input.point);
    core.select(resolveClickSelection(selectedIds, hitId, input.shiftKey));
    if (hitId !== null) return true;

    core.setInteraction({
      kind: "marquee",
      origin: input.point,
      current: input.point,
      isAdditive: input.shiftKey,
    });
    return true;
  };

  const pointerMove = (input: PointerInput) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind === "marquee") {
      core.setInteraction({ ...interaction, current: input.point });
    }
  };

  const finishMarquee = (
    origin: PointerInput["point"],
    current: PointerInput["point"],
    isAdditive: boolean,
  ) => {
    const { doc, selectedIds } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const scale = page.viewport.scale.x;
    const rect = rectFromPoints(origin, current);
    const isClick =
      Math.max(rect.width, rect.height) * scale < MIN_MARQUEE_PIXELS;
    if (isClick) return;
    core.select(
      resolveMarqueeSelection(
        selectedIds,
        pickRootsInRect(indexFor(page), rect),
        isAdditive,
      ),
    );
  };

  const pointerUp = (input: PointerInput) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind === "marquee") {
      finishMarquee(interaction.origin, input.point, interaction.isAdditive);
    }
    core.setInteraction(IDLE_INTERACTION);
  };

  const cancel = () => core.setInteraction(IDLE_INTERACTION);

  return { pointerDown, pointerMove, pointerUp, cancel };
}
