import type { Command } from "../commands/types";
import { getCurrentPage, type PageState } from "../document";
import { rootContentBounds } from "../fit";
import { fitViewport, type ViewSize } from "../viewport";
import { buildComponentIndex } from "../components/index-components";
import { viewPage } from "../components/view-page";
import {
  buildSpatialIndex,
  hitDescendant,
  hitTest,
  resolveDropTarget,
  type SpatialIndex,
} from "../spatial-index";
import type { DispatchResult, EditorCore } from "../session";
import type { NodeTree } from "../types";
import {
  captureClipboard,
  createClipboardToken,
  planPaste,
  type ClipboardMode,
  type ClipboardStore,
} from "./clipboard";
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
  resolveShortcut,
  type KeyInput,
  type ShortcutAction,
} from "./shortcuts";
import {
  pickRootsInRect,
  resolveClickSelection,
  resolveMarqueeSelection,
} from "./selection";
import { beginTextEdit } from "./text-edit";
import {
  canRotateNodes,
  hasTransformMoved,
  hitTransformHandle,
  pickTransformableIds,
  planTransform,
  resolveTransformBox,
} from "./transform";
import {
  IDLE_INTERACTION,
  type CreateInteraction,
  type CreateTool,
  type DragInteraction,
  type MarqueeInteraction,
  type TransformInteraction,
} from "./types";

const MIN_MARQUEE_PIXELS = 3;

export interface InputControllerOptions {
  readonly createId: () => string;
  readonly defaults: CreateDefaults;
  readonly isReadOnly: boolean;
  readonly clipboard: ClipboardStore;
}

export interface InputController {
  readonly pointerDown: (input: PointerInput) => boolean;
  readonly pointerMove: (input: PointerInput) => void;
  readonly pointerUp: (input: PointerInput) => void;
  readonly doubleClick: (input: PointerInput) => void;
  readonly cancel: () => void;
  readonly keyDown: (input: KeyInput, size: ViewSize) => boolean;
  readonly setModifiers: (shiftKey: boolean, altKey: boolean) => void;
  readonly copy: () => string | null;
  readonly cut: () => string | null;
  readonly paste: (token: string) => boolean;
  readonly insertNodes: (nodes: readonly NodeTree[]) => void;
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
    const nodeIds = pickDraggableIds(page, indexFor(page), selectedIds);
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

  const startTransform = (page: PageState, input: PointerInput): boolean => {
    if (options.isReadOnly) return false;
    const nodeIds = pickTransformableIds(page, core.getSnapshot().selectedIds);
    const box = resolveTransformBox(page, nodeIds);
    if (box === null) return false;
    const handle = hitTransformHandle(
      box,
      canRotateNodes(page, nodeIds),
      input.point,
      page.viewport.scale.x,
    );
    if (handle === null) return false;
    core.setInteraction({
      kind: "transform",
      handle,
      origin: input.point,
      current: input.point,
      nodeIds,
      shiftKey: input.shiftKey,
      altKey: input.altKey,
      hasMoved: false,
    });
    return true;
  };

  const pointerDown = (input: PointerInput): boolean => {
    const { doc, selectedIds, tool } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return false;
    if (tool !== "MOVE") {
      startCreate(tool, input);
      return true;
    }
    if (startTransform(page, input)) return true;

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

  const advanceTransform = (
    transform: TransformInteraction,
    input: PointerInput,
    scale: number,
  ): TransformInteraction => ({
    ...transform,
    current: input.point,
    shiftKey: input.shiftKey,
    altKey: input.altKey,
    hasMoved: hasTransformMoved(transform, input.point, scale),
  });

  const moveTransform = (
    transform: TransformInteraction,
    input: PointerInput,
  ) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    core.setInteraction(
      advanceTransform(transform, input, page.viewport.scale.x),
    );
  };

  const pointerMove = (input: PointerInput) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind === "create") moveCreate(interaction, input);
    if (interaction.kind === "marquee") {
      core.setInteraction({ ...interaction, current: input.point });
    }
    if (interaction.kind === "drag") moveDrag(interaction, input);
    if (interaction.kind === "transform") moveTransform(interaction, input);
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

  const finishTransform = (
    transform: TransformInteraction,
    input: PointerInput,
  ) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    const finished = advanceTransform(transform, input, page.viewport.scale.x);
    if (!finished.hasMoved) return;
    const commands = planTransform(page, finished);
    if (commands.length > 0) core.transaction(commands);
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
    if (interaction.kind === "transform") finishTransform(interaction, input);
    core.setInteraction(IDLE_INTERACTION);
  };

  const doubleClick = (input: PointerInput) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (options.isReadOnly || page === null) return;
    const view = viewPage(
      page,
      buildComponentIndex(core.getSnapshot().doc, core.getSnapshot().caches),
    );
    const index = indexFor(view);
    const hitId = hitTest(index, input.point);
    if (hitId === null) return;
    const hit = view.nodes[hitId];
    if (hit === undefined) return;
    const textId =
      hit.kind === "INSTANCE"
        ? hitDescendant(index, input.point, hitId, "TEXT")
        : null;
    beginTextEdit(core, textId ?? hitId);
  };

  const cancel = () => core.setInteraction(IDLE_INTERACTION);

  const fitToContent = (size: ViewSize) => {
    const page = getCurrentPage(core.getSnapshot().doc);
    if (page === null) return;
    const bounds = rootContentBounds(indexFor(page));
    if (bounds !== null) core.setViewport(fitViewport(bounds, size));
  };

  const deleteSelection = () => {
    const { doc, selectedIds } = core.getSnapshot();
    if (doc.currentPageId === null || selectedIds.length === 0) return;
    core.dispatch({
      kind: "deleteNodes",
      pageId: doc.currentPageId,
      nodeIds: selectedIds,
    });
    core.setTool("MOVE");
  };

  const groupSelection = () => {
    const { doc, selectedIds } = core.getSnapshot();
    if (doc.currentPageId === null || selectedIds.length === 0) return;
    const groupId = options.createId();
    const result = core.dispatch({
      kind: "groupInLayout",
      pageId: doc.currentPageId,
      nodeIds: selectedIds,
      groupId,
    });
    if (result.kind === "ok") core.select([groupId]);
  };

  const escape = () => {
    core.setInteraction(IDLE_INTERACTION);
    core.setTool("MOVE");
    core.select([]);
  };

  const stepHistory = (step: () => DispatchResult) => {
    if (core.getSnapshot().interaction.kind === "idle") step();
  };

  const runShortcut = (action: ShortcutAction, size: ViewSize) => {
    switch (action.kind) {
      case "setTool":
        core.setTool(action.tool);
        return;
      case "delete":
        deleteSelection();
        return;
      case "group":
        groupSelection();
        return;
      case "fit":
        fitToContent(size);
        return;
      case "escape":
        escape();
        return;
      case "undo":
        stepHistory(core.undo);
        return;
      case "redo":
        stepHistory(core.redo);
        return;
    }
  };

  const keyDown = (input: KeyInput, size: ViewSize): boolean => {
    const action = resolveShortcut(input, {
      hasSelection: core.getSnapshot().selectedIds.length > 0,
      isReadOnly: options.isReadOnly,
    });
    if (action === null) return false;
    runShortcut(action, size);
    return true;
  };

  const setModifiers = (shiftKey: boolean, altKey: boolean) => {
    const { interaction } = core.getSnapshot();
    if (interaction.kind !== "transform") return;
    if (interaction.shiftKey === shiftKey && interaction.altKey === altKey) {
      return;
    }
    core.setInteraction({ ...interaction, shiftKey, altKey });
  };

  const capture = (mode: ClipboardMode): string | null => {
    const { doc, selectedIds, caches } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (page === null) return null;
    const entry = captureClipboard(
      page,
      buildComponentIndex(doc, caches),
      selectedIds,
      mode,
      createClipboardToken(options.createId()),
    );
    if (entry === null) return null;
    options.clipboard.set(entry);
    return entry.token;
  };

  const copy = () => capture("COPY");

  const cut = (): string | null => {
    const token = capture("CUT");
    if (token !== null) deleteSelection();
    return token;
  };

  const paste = (token: string): boolean => {
    const entry = options.clipboard.get();
    const { doc, caches } = core.getSnapshot();
    const page = getCurrentPage(doc);
    if (entry === null || entry.token !== token || page === null) return false;
    const plan = planPaste(
      page,
      buildComponentIndex(doc, caches),
      entry,
      options.createId,
    );
    const result = core.transaction(plan.commands);
    if (result.kind !== "ok") return false;
    core.select(plan.resultIds);
    options.clipboard.set({ ...entry, mode: "COPY" });
    return true;
  };

  const insertNodes = (nodes: readonly NodeTree[]) => {
    const { doc } = core.getSnapshot();
    if (doc.currentPageId === null || nodes.length === 0) return;
    const pageId = doc.currentPageId;
    const result = core.transaction(
      nodes.map(
        (node): Command => ({
          kind: "createNode",
          pageId,
          parentId: null,
          index: null,
          node,
        }),
      ),
    );
    if (result.kind === "ok") core.select(nodes.map((node) => node.id));
  };

  return {
    pointerDown,
    pointerMove,
    pointerUp,
    doubleClick,
    cancel,
    keyDown,
    setModifiers,
    copy,
    cut,
    paste,
    insertNodes,
  };
}
