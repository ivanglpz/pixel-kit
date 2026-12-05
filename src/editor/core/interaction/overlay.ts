import { viewPage } from "../components/view-page";
import {
  buildComponentIndex,
  type ComponentIndex,
} from "../components/index-components";
import { getCurrentPage, getNode, type PageState } from "../document";
import { buildScene, diffScene, type RenderNode, type Scene } from "../scene";
import type { EditorSnapshot } from "../session";
import type { Rect } from "../spatial-index";
import { getWorldMatrix } from "../tree";
import type { Point } from "../types";
import { dragDelta, hasSameParent, translateMatrix } from "./drag";
import {
  type OverlayBox,
  type OverlayBoxStyle,
  type OverlayDrag,
  type OverlayPreview,
  type OverlayScene,
  type OverlayStroke,
  type OverlayTransformer,
} from "./overlay-scene";
import { rectFromPoints } from "./rect";
import { resolveCreateRect } from "./create";
import {
  canRotateNodes,
  pickTransformableIds,
  previewTransform,
  resolveTransformBox,
  type TransformPreview,
} from "./transform";
import type { CreateInteraction, DragInteraction } from "./types";

export interface OverlayContext {
  readonly scene: Scene | null;
  readonly isReadOnly: boolean;
}

const NO_OFFSET: Point = { x: 0, y: 0 };

function nodeBox(
  page: PageState,
  nodeId: string,
  style: OverlayBoxStyle,
  offset: Point,
): readonly OverlayBox[] {
  const node = getNode(page, nodeId);
  if (node === null) return [];
  return [
    {
      style,
      world: translateMatrix(getWorldMatrix(page, nodeId), offset.x, offset.y),
      width: node.props.width,
      height: node.props.height,
    },
  ];
}

function dropTargetBox(
  page: PageState,
  drag: DragInteraction,
): readonly OverlayBox[] {
  const isNewParent =
    drag.hasMoved &&
    drag.dropTargetId !== null &&
    !hasSameParent(page, drag.nodeIds, drag.dropTargetId);
  if (!isNewParent || drag.dropTargetId === null) return [];
  return nodeBox(page, drag.dropTargetId, "drop-target", NO_OFFSET);
}

function selectionBoxes(
  page: PageState,
  snapshot: EditorSnapshot,
  drag: DragInteraction | null,
): readonly OverlayBox[] {
  return snapshot.selectedIds.flatMap((id) => {
    const offset =
      drag !== null && drag.nodeIds.includes(id) ? dragDelta(drag) : NO_OFFSET;
    return nodeBox(page, id, "selection", offset);
  });
}

function agentBoxes(
  page: PageState,
  snapshot: EditorSnapshot,
): readonly OverlayBox[] {
  return snapshot.agentMarks.flatMap((id) =>
    nodeBox(page, id, "agent", NO_OFFSET),
  );
}

function interactionBoxes(
  snapshot: EditorSnapshot,
  page: PageState,
  transformer: OverlayTransformer | null,
): readonly OverlayBox[] {
  const { interaction } = snapshot;
  if (interaction.kind === "drag") {
    return [
      ...selectionBoxes(page, snapshot, interaction),
      ...dropTargetBox(page, interaction),
    ];
  }
  const isSingleTransformer =
    transformer !== null && snapshot.selectedIds.length === 1;
  const selection = isSingleTransformer
    ? []
    : selectionBoxes(page, snapshot, null);
  if (interaction.kind === "create" && interaction.tool !== "DRAW") {
    return [...selection, ...draftBox(page, interaction)];
  }
  return selection;
}

function draftBox(
  page: PageState,
  create: CreateInteraction,
): readonly OverlayBox[] {
  const rect = resolveCreateRect(create, page.viewport.scale.x);
  return [
    {
      style: "draft",
      world: [1, 0, 0, 1, rect.x, rect.y],
      width: rect.width,
      height: rect.height,
    },
  ];
}

function draftStroke(snapshot: EditorSnapshot): OverlayStroke | null {
  const { interaction, drawConfig } = snapshot;
  if (interaction.kind !== "create" || interaction.tool !== "DRAW") return null;
  return {
    points: interaction.points,
    color: drawConfig.strokeColor,
    width: drawConfig.strokeWidth,
    lineCap: drawConfig.lineCap,
    lineJoin: drawConfig.lineJoin,
  };
}

function marqueeRect(snapshot: EditorSnapshot): Rect | null {
  const { interaction } = snapshot;
  if (interaction.kind !== "marquee") return null;
  return rectFromPoints(interaction.origin, interaction.current);
}

function draggedContent(snapshot: EditorSnapshot): OverlayDrag | null {
  const { interaction } = snapshot;
  if (interaction.kind !== "drag" || !interaction.hasMoved) return null;
  const offset = dragDelta(interaction);
  return {
    ids: interaction.nodeIds,
    dx: offset.x,
    dy: offset.y,
    hidesSource: !interaction.isCopy,
  };
}

function transformPreviewOf(
  snapshot: EditorSnapshot,
  page: PageState,
): TransformPreview | null {
  const { interaction } = snapshot;
  if (interaction.kind !== "transform") return null;
  return previewTransform(snapshot.doc, page, interaction);
}

function transformerOf(
  snapshot: EditorSnapshot,
  page: PageState,
  preview: TransformPreview | null,
): OverlayTransformer | null {
  const { interaction, tool, selectedIds } = snapshot;
  if (tool !== "MOVE") return null;
  if (interaction.kind !== "idle" && interaction.kind !== "transform") {
    return null;
  }
  const nodeIds =
    interaction.kind === "transform"
      ? interaction.nodeIds
      : pickTransformableIds(page, selectedIds);
  const box =
    preview !== null && nodeIds.length > 1
      ? preview.box
      : resolveTransformBox(page, nodeIds);
  if (box === null) return null;
  return {
    world: box.world,
    width: box.width,
    height: box.height,
    canRotate: canRotateNodes(page, nodeIds),
  };
}

function topChangedIds(
  scene: Scene,
  changed: Readonly<Record<string, true>>,
  ids: readonly string[],
): readonly string[] {
  return ids.flatMap((id) => {
    if (Object.hasOwn(changed, id)) return [id];
    const node = Object.hasOwn(scene.nodes, id) ? scene.nodes[id] : undefined;
    if (node === undefined) return [];
    return topChangedIds(scene, changed, node.children);
  });
}

function overlayPreviewOf(
  preview: TransformPreview | null,
  scene: Scene | null,
  components: ComponentIndex,
): OverlayPreview | null {
  if (preview === null || scene === null) return null;
  const previewScene = buildScene(preview.page, scene, components);
  const nodes: readonly RenderNode[] = diffScene(scene, previewScene).upserts;
  const changed = Object.fromEntries(
    nodes.map((node): [string, true] => [node.id, true]),
  );
  return {
    ids: topChangedIds(previewScene, changed, previewScene.rootIds),
    nodes,
  };
}

function withAgentBoxes(
  snapshot: EditorSnapshot,
  page: PageState,
  transformer: OverlayTransformer | null,
): readonly OverlayBox[] {
  return [
    ...agentBoxes(page, snapshot),
    ...interactionBoxes(snapshot, page, transformer),
  ];
}

export function buildOverlay(
  snapshot: EditorSnapshot,
  context: OverlayContext,
): OverlayScene {
  const page = getCurrentPage(snapshot.doc);
  const preview = page === null ? null : transformPreviewOf(snapshot, page);
  const shownPage = preview === null ? page : preview.page;
  const components = buildComponentIndex(snapshot.doc, snapshot.caches);
  const transformer =
    shownPage === null || context.isReadOnly
      ? null
      : transformerOf(snapshot, shownPage, preview);
  return {
    boxes:
      shownPage === null
        ? []
        : withAgentBoxes(
            snapshot,
            viewPage(shownPage, components),
            transformer,
          ),
    dragged: draggedContent(snapshot),
    preview: overlayPreviewOf(preview, context.scene, components),
    transformer,
    editingId:
      snapshot.interaction.kind === "text-edit"
        ? snapshot.interaction.nodeId
        : null,
    marquee: marqueeRect(snapshot),
    stroke: draftStroke(snapshot),
  };
}
