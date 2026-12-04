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
import {
  planArrange,
  planDuplicate,
  selectableRootIds,
  type ArrangeDirection,
} from "./canvas-menu";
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
  readonly contextMenu: (input: PointerInput) => void;
  readonly duplicate: () => void;
  readonly group: () => void;
  readonly arrange: (direction: ArrangeDirection) => void;
  readonly selectAll: () => void;
  readonly deleteSelection: () => void;
}

interface ControllerContext {
  readonly core: EditorCore;
  readonly options: InputControllerOptions;
  readonly indexFor: (page: PageState) => SpatialIndex;
}

function createIndexLookup(): (page: PageState) => SpatialIndex {
  const indexes = new WeakMap<PageState["nodes"], SpatialIndex>();
  return (page) => {
    const cached = indexes.get(page.nodes) ?? null;
    if (cached !== null) return cached;
    const built = buildSpatialIndex(page);
    indexes.set(page.nodes, built);
    return built;
  };
}

function startDrag(
  ctx: ControllerContext,
  page: PageState,
  hitId: string,
  wasSelected: boolean,
  input: PointerInput,
) {
  const { selectedIds } = ctx.core.getSnapshot();
  const nodeIds = pickDraggableIds(page, ctx.indexFor(page), selectedIds);
  if (!selectedIds.includes(hitId) || nodeIds.length === 0) return;
  ctx.core.setInteraction({
    kind: "drag",
    origin: input.point,
    current: input.point,
    hitId,
    nodeIds,
    isCopy: input.altKey,
    collapsesOnClick: wasSelected && !input.shiftKey && selectedIds.length > 1,
    hasMoved: false,
    dropTargetId: null,
  });
}

function startCreate(
  ctx: ControllerContext,
  tool: CreateTool,
  input: PointerInput,
) {
  ctx.core.select([]);
  ctx.core.setInteraction({
    kind: "create",
    tool,
    origin: input.point,
    current: input.point,
    points: [input.point.x, input.point.y, input.point.x, input.point.y],
  });
}

function startTransform(
  ctx: ControllerContext,
  page: PageState,
  input: PointerInput,
): boolean {
  if (ctx.options.isReadOnly) return false;
  const nodeIds = pickTransformableIds(
    page,
    ctx.core.getSnapshot().selectedIds,
  );
  const box = resolveTransformBox(page, nodeIds);
  if (box === null) return false;
  const handle = hitTransformHandle(
    box,
    canRotateNodes(page, nodeIds),
    input.point,
    page.viewport.scale.x,
  );
  if (handle === null) return false;
  ctx.core.setInteraction({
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
}

function pointerDown(ctx: ControllerContext, input: PointerInput): boolean {
  const { doc, selectedIds, tool } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return false;
  if (tool !== "MOVE") {
    startCreate(ctx, tool, input);
    return true;
  }
  if (startTransform(ctx, page, input)) return true;

  const hitId = hitTest(ctx.indexFor(page), input.point);
  ctx.core.select(resolveClickSelection(selectedIds, hitId, input.shiftKey));
  if (hitId !== null) {
    startDrag(ctx, page, hitId, selectedIds.includes(hitId), input);
    return true;
  }

  ctx.core.setInteraction({
    kind: "marquee",
    origin: input.point,
    current: input.point,
    isAdditive: input.shiftKey,
  });
  return true;
}

function moveDrag(
  ctx: ControllerContext,
  drag: DragInteraction,
  input: PointerInput,
) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const hasMoved =
    drag.hasMoved ||
    hasCrossedThreshold(drag.origin, input.point, page.viewport.scale.x);
  if (!hasMoved) return;
  ctx.core.setInteraction({
    ...drag,
    current: input.point,
    hasMoved,
    dropTargetId: resolveDropTarget(
      ctx.indexFor(page),
      input.point,
      drag.nodeIds,
    ),
  });
}

function moveCreate(
  ctx: ControllerContext,
  create: CreateInteraction,
  input: PointerInput,
) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  ctx.core.setInteraction(
    advanceCreate(create, input.point, page.viewport.scale.x),
  );
}

function advanceTransform(
  transform: TransformInteraction,
  input: PointerInput,
  scale: number,
): TransformInteraction {
  return {
    ...transform,
    current: input.point,
    shiftKey: input.shiftKey,
    altKey: input.altKey,
    hasMoved: hasTransformMoved(transform, input.point, scale),
  };
}

function moveTransform(
  ctx: ControllerContext,
  transform: TransformInteraction,
  input: PointerInput,
) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  ctx.core.setInteraction(
    advanceTransform(transform, input, page.viewport.scale.x),
  );
}

function pointerMove(ctx: ControllerContext, input: PointerInput) {
  const { interaction } = ctx.core.getSnapshot();
  if (interaction.kind === "create") moveCreate(ctx, interaction, input);
  if (interaction.kind === "marquee") {
    ctx.core.setInteraction({ ...interaction, current: input.point });
  }
  if (interaction.kind === "drag") moveDrag(ctx, interaction, input);
  if (interaction.kind === "transform") moveTransform(ctx, interaction, input);
}

function finishMarquee(
  ctx: ControllerContext,
  marquee: MarqueeInteraction,
  input: PointerInput,
) {
  const { doc, selectedIds } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return;
  const rect = rectFromPoints(marquee.origin, input.point);
  const isClick =
    Math.max(rect.width, rect.height) * page.viewport.scale.x <
    MIN_MARQUEE_PIXELS;
  if (isClick) return;
  ctx.core.select(
    resolveMarqueeSelection(
      selectedIds,
      pickRootsInRect(ctx.indexFor(page), rect),
      marquee.isAdditive,
    ),
  );
}

function finishDrag(
  ctx: ControllerContext,
  drag: DragInteraction,
  input: PointerInput,
) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  if (!drag.hasMoved) {
    if (drag.collapsesOnClick) ctx.core.select([drag.hitId]);
    return;
  }
  const delta = {
    x: input.point.x - drag.origin.x,
    y: input.point.y - drag.origin.y,
  };
  const dropTargetId = resolveDropTarget(
    ctx.indexFor(page),
    input.point,
    drag.nodeIds,
  );
  const plan = drag.isCopy
    ? planCopy(page, drag.nodeIds, delta, dropTargetId, ctx.options.createId)
    : planMove(page, drag.nodeIds, delta, dropTargetId);
  const result = ctx.core.transaction(plan.commands);
  if (result.kind === "ok") ctx.core.select(plan.resultIds);
}

function finishTransform(
  ctx: ControllerContext,
  transform: TransformInteraction,
  input: PointerInput,
) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const finished = advanceTransform(transform, input, page.viewport.scale.x);
  if (!finished.hasMoved) return;
  const commands = planTransform(page, finished);
  if (commands.length > 0) ctx.core.transaction(commands);
}

function finishCreate(
  ctx: ControllerContext,
  create: CreateInteraction,
  input: PointerInput,
) {
  const { doc, drawConfig } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return;
  const node = buildCreatedNode(
    advanceCreate(create, input.point, page.viewport.scale.x),
    page.viewport.scale.x,
    drawConfig,
    ctx.options.defaults,
    ctx.options.createId(),
  );
  const result = ctx.core.dispatch({
    kind: "createNode",
    pageId: page.id,
    parentId: null,
    index: null,
    node,
  });
  if (result.kind === "ok") ctx.core.select([node.id]);
  ctx.core.setTool("MOVE");
}

function pointerUp(ctx: ControllerContext, input: PointerInput) {
  const { interaction } = ctx.core.getSnapshot();
  if (interaction.kind === "create") finishCreate(ctx, interaction, input);
  if (interaction.kind === "marquee") finishMarquee(ctx, interaction, input);
  if (interaction.kind === "drag") finishDrag(ctx, interaction, input);
  if (interaction.kind === "transform") {
    finishTransform(ctx, interaction, input);
  }
  ctx.core.setInteraction(IDLE_INTERACTION);
}

function doubleClick(ctx: ControllerContext, input: PointerInput) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (ctx.options.isReadOnly || page === null) return;
  const view = viewPage(
    page,
    buildComponentIndex(
      ctx.core.getSnapshot().doc,
      ctx.core.getSnapshot().caches,
    ),
  );
  const index = ctx.indexFor(view);
  const hitId = hitTest(index, input.point);
  if (hitId === null) return;
  const hit = view.nodes[hitId];
  if (hit === undefined) return;
  const textId =
    hit.kind === "INSTANCE"
      ? hitDescendant(index, input.point, hitId, "TEXT")
      : null;
  beginTextEdit(ctx.core, textId ?? hitId);
}

function fitToContent(ctx: ControllerContext, size: ViewSize) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const bounds = rootContentBounds(ctx.indexFor(page));
  if (bounds !== null) ctx.core.setViewport(fitViewport(bounds, size));
}

function deleteSelection(ctx: ControllerContext) {
  const { doc, selectedIds } = ctx.core.getSnapshot();
  if (doc.currentPageId === null || selectedIds.length === 0) return;
  ctx.core.dispatch({
    kind: "deleteNodes",
    pageId: doc.currentPageId,
    nodeIds: selectedIds,
  });
  ctx.core.setTool("MOVE");
}

function groupSelection(ctx: ControllerContext) {
  const { doc, selectedIds } = ctx.core.getSnapshot();
  if (doc.currentPageId === null || selectedIds.length === 0) return;
  const groupId = ctx.options.createId();
  const result = ctx.core.dispatch({
    kind: "groupInLayout",
    pageId: doc.currentPageId,
    nodeIds: selectedIds,
    groupId,
  });
  if (result.kind === "ok") ctx.core.select([groupId]);
}

function escape(ctx: ControllerContext) {
  ctx.core.setInteraction(IDLE_INTERACTION);
  ctx.core.setTool("MOVE");
  ctx.core.select([]);
}

function stepHistory(ctx: ControllerContext, step: () => DispatchResult) {
  if (ctx.core.getSnapshot().interaction.kind === "idle") step();
}

function runShortcut(
  ctx: ControllerContext,
  action: ShortcutAction,
  size: ViewSize,
) {
  switch (action.kind) {
    case "setTool":
      ctx.core.setTool(action.tool);
      return;
    case "delete":
      deleteSelection(ctx);
      return;
    case "group":
      groupSelection(ctx);
      return;
    case "fit":
      fitToContent(ctx, size);
      return;
    case "escape":
      escape(ctx);
      return;
    case "undo":
      stepHistory(ctx, ctx.core.undo);
      return;
    case "redo":
      stepHistory(ctx, ctx.core.redo);
      return;
  }
}

function keyDown(
  ctx: ControllerContext,
  input: KeyInput,
  size: ViewSize,
): boolean {
  const action = resolveShortcut(input, {
    hasSelection: ctx.core.getSnapshot().selectedIds.length > 0,
    isReadOnly: ctx.options.isReadOnly,
  });
  if (action === null) return false;
  runShortcut(ctx, action, size);
  return true;
}

function setModifiers(
  ctx: ControllerContext,
  shiftKey: boolean,
  altKey: boolean,
) {
  const { interaction } = ctx.core.getSnapshot();
  if (interaction.kind !== "transform") return;
  if (interaction.shiftKey === shiftKey && interaction.altKey === altKey) {
    return;
  }
  ctx.core.setInteraction({ ...interaction, shiftKey, altKey });
}

function capture(ctx: ControllerContext, mode: ClipboardMode): string | null {
  const { doc, selectedIds, caches } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return null;
  const entry = captureClipboard(
    page,
    buildComponentIndex(doc, caches),
    selectedIds,
    mode,
    createClipboardToken(ctx.options.createId()),
  );
  if (entry === null) return null;
  ctx.options.clipboard.set(entry);
  return entry.token;
}

function cut(ctx: ControllerContext): string | null {
  const token = capture(ctx, "CUT");
  if (token !== null) deleteSelection(ctx);
  return token;
}

function paste(ctx: ControllerContext, token: string): boolean {
  const entry = ctx.options.clipboard.get();
  const { doc, caches } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (entry === null || entry.token !== token || page === null) return false;
  const plan = planPaste(
    page,
    buildComponentIndex(doc, caches),
    entry,
    ctx.options.createId,
  );
  const result = ctx.core.transaction(plan.commands);
  if (result.kind !== "ok") return false;
  ctx.core.select(plan.resultIds);
  ctx.options.clipboard.set({ ...entry, mode: "COPY" });
  return true;
}

function insertNodes(ctx: ControllerContext, nodes: readonly NodeTree[]) {
  const { doc } = ctx.core.getSnapshot();
  if (doc.currentPageId === null || nodes.length === 0) return;
  const pageId = doc.currentPageId;
  const result = ctx.core.transaction(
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
  if (result.kind === "ok") ctx.core.select(nodes.map((node) => node.id));
}

function contextMenuAt(ctx: ControllerContext, input: PointerInput) {
  const { doc, selectedIds } = ctx.core.getSnapshot();
  const page = getCurrentPage(doc);
  if (page === null) return;
  const hitId = hitTest(ctx.indexFor(page), input.point);
  if (hitId === null) {
    ctx.core.select([]);
    return;
  }
  if (!selectedIds.includes(hitId)) ctx.core.select([hitId]);
}

function duplicateSelection(ctx: ControllerContext) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const plan = planDuplicate(
    page,
    ctx.core.getSnapshot().selectedIds,
    ctx.options.createId,
  );
  if (plan.commands.length === 0) return;
  const result = ctx.core.transaction(plan.commands);
  if (result.kind === "ok") ctx.core.select(plan.resultIds);
}

function arrangeSelection(ctx: ControllerContext, direction: ArrangeDirection) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page === null) return;
  const commands = planArrange(
    page,
    ctx.core.getSnapshot().selectedIds,
    direction,
  );
  if (commands.length > 0) ctx.core.transaction(commands);
}

function selectEverything(ctx: ControllerContext) {
  const page = getCurrentPage(ctx.core.getSnapshot().doc);
  if (page !== null) ctx.core.select(selectableRootIds(page));
}

export function createInputController(
  core: EditorCore,
  options: InputControllerOptions,
): InputController {
  const ctx: ControllerContext = {
    core,
    options,
    indexFor: createIndexLookup(),
  };
  return {
    pointerDown: (input) => pointerDown(ctx, input),
    pointerMove: (input) => pointerMove(ctx, input),
    pointerUp: (input) => pointerUp(ctx, input),
    doubleClick: (input) => doubleClick(ctx, input),
    cancel: () => core.setInteraction(IDLE_INTERACTION),
    keyDown: (input, size) => keyDown(ctx, input, size),
    setModifiers: (shiftKey, altKey) => setModifiers(ctx, shiftKey, altKey),
    copy: () => capture(ctx, "COPY"),
    cut: () => cut(ctx),
    paste: (token) => paste(ctx, token),
    insertNodes: (nodes) => insertNodes(ctx, nodes),
    contextMenu: (input) => contextMenuAt(ctx, input),
    duplicate: () => duplicateSelection(ctx),
    group: () => groupSelection(ctx),
    arrange: (direction) => arrangeSelection(ctx, direction),
    selectAll: () => selectEverything(ctx),
    deleteSelection: () => deleteSelection(ctx),
  };
}
