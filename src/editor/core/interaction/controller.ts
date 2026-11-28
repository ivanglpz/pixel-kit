import { getCurrentPage, type PageState } from "../document";
import {
  buildSpatialIndex,
  hitTest,
  resolveDropTarget,
  type SpatialIndex,
} from "../spatial-index";
import type { EditorCore } from "../session";
import { advanceCreate, buildCreatedNode, type CreateDefaults } from "./create";
import {
  hasCrossedThreshold,
  pickDraggableIds,
  planCopy,
  planMove,
} from "./drag";
import type { PointerInput } from "./input";
import { rectFromPoints } from "./rect";
import {
  pickRootsInRect,
  resolveClickSelection,
  resolveMarqueeSelection,
} from "./selection";
import {
  IDLE_INTERACTION,
  type CreateInteraction,
  type CreateTool,
  type DragInteraction,
  type MarqueeInteraction,
} from "./types";

const MIN_MARQUEE_PIXELS = 3;

export interface InputControllerOptions {
  readonly createId: () => string;
  readonly defaults: CreateDefaults;
}

export interface InputController {
  readonly pointerDown: (input: PointerInput) => boolean;
  readonly pointerMove: (input: PointerInput) => void;
  readonly pointerUp: (input: PointerInput) => void;
  readonly cancel: () => void;
}

export function createInputController(
  core: EditorCore,
  options: InputControllerOptions,
): InputController {
  const indexes = new WeakMap<PageState["nodes"], SpatialIndex>();

  const indexFor = (page: PageState): SpatialIndex => {
    const cached = indexes.get(page.nodes) ?? null;
    if (cached !== null) return cached;
    const built = buildSpatialIndex(page);
    indexes.set(page.nodes, built);
    return built;
  };

  const startDrag = (
    page: PageState,
    hitId: string,
    wasSelected: boolean,
    input: PointerInput,
  ) => {
    const { selectedIds } = core.getSnapshot();
    const nodeIds = pickDraggableIds(page, selectedIds);
    if (!selectedIds.includes(hitId) || nodeIds.length === 0) return;
    core.setInteraction({
      kind: "drag",
      origin: input.point,
      current: input.point,
      hitId,
      nodeIds,
      isCopy: input.altKey,
      collapsesOnClick:
        wasSelected && !input.shiftKey && selectedIds.length > 1,
      hasMoved: false,
      dropTargetId: null,
    });
  };

  const startCreate = (tool: CreateTool, input: PointerInput) => {
    core.select([]);
    core.setInteraction({
      kind: "create",
      tool,
      origin: input.point,
      current: input.point,
      points: [input.point.x, input.point.y, input.point.x, input.point.y],
    });
  };

  const pointerDown = (input: PointerInput): boolean => {
    const { doc, selectedIds, tool } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return false;
    if (tool !== "MOVE") {
      startCreate(tool, input);
      return true;
    }

    const hitId = hitTest(indexFor(page), input.point);
    core.select(resolveClickSelection(selectedIds, hitId, input.shiftKey));
    if (hitId !== null) {
      startDrag(page, hitId, selectedIds.includes(hitId), input);
      return true;
    }

    core.setInteraction({
      kind: "marquee",
      origin: input.point,
      current: input.point,
      isAdditive: input.shiftKey,
    });
    return true;
  };

  const moveDrag = (drag: DragInteraction, input: PointerInput) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    const hasMoved =
      drag.hasMoved ||
      hasCrossedThreshold(drag.origin, input.point, page.viewport.scale.x);
    if (!hasMoved) return;
    core.setInteraction({
      ...drag,
      current: input.point,
      hasMoved,
      dropTargetId: resolveDropTarget(
        indexFor(page),
        input.point,
        drag.nodeIds,
      ),
    });
  };

  const moveCreate = (create: CreateInteraction, input: PointerInput) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    core.setInteraction(
      advanceCreate(create, input.point, page.viewport.scale.x),
    );
  };

  const pointerMove = (input: PointerInput) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind === "create") moveCreate(interaction, input);
    if (interaction.kind === "marquee") {
      core.setInteraction({ ...interaction, current: input.point });
    }
    if (interaction.kind === "drag") moveDrag(interaction, input);
  };

  const finishMarquee = (marquee: MarqueeInteraction, input: PointerInput) => {
    const { doc, selectedIds } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const rect = rectFromPoints(marquee.origin, input.point);
    const isClick =
      Math.max(rect.width, rect.height) * page.viewport.scale.x <
      MIN_MARQUEE_PIXELS;
    if (isClick) return;
    core.select(
      resolveMarqueeSelection(
        selectedIds,
        pickRootsInRect(indexFor(page), rect),
        marquee.isAdditive,
      ),
    );
  };

  const finishDrag = (drag: DragInteraction, input: PointerInput) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    if (!drag.hasMoved) {
      if (drag.collapsesOnClick) core.select([drag.hitId]);
      return;
    }
    const delta = {
      x: input.point.x - drag.origin.x,
      y: input.point.y - drag.origin.y,
    };
    const dropTargetId = resolveDropTarget(
      indexFor(page),
      input.point,
      drag.nodeIds,
    );
    const plan = drag.isCopy
      ? planCopy(page, drag.nodeIds, delta, dropTargetId, options.createId)
      : planMove(page, drag.nodeIds, delta, dropTargetId);
    const result = core.transaction(plan.commands);
    if (result.kind === "ok") core.select(plan.resultIds);
  };

  const finishCreate = (create: CreateInteraction, input: PointerInput) => {
    const { doc, drawConfig } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return;
    const node = buildCreatedNode(
      advanceCreate(create, input.point, page.viewport.scale.x),
      page.viewport.scale.x,
      drawConfig,
      options.defaults,
      options.createId(),
    );
    const result = core.dispatch({
      kind: "createNode",
      pageId: page.id,
      parentId: null,
      index: null,
      node,
    });
    if (result.kind === "ok") core.select([node.id]);
    core.setTool("MOVE");
  };

  const pointerUp = (input: PointerInput) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind === "create") finishCreate(interaction, input);
    if (interaction.kind === "marquee") finishMarquee(interaction, input);
    if (interaction.kind === "drag") finishDrag(interaction, input);
    core.setInteraction(IDLE_INTERACTION);
  };

  const cancel = () => core.setInteraction(IDLE_INTERACTION);

  return { pointerDown, pointerMove, pointerUp, cancel };
}
