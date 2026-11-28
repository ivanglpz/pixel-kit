import { getCurrentPage, getNode, type PageState } from "../document";
import type { Matrix } from "../matrix";
import type { EditorSnapshot } from "../session";
import type { Rect } from "../spatial-index";
import { getWorldMatrix } from "../tree";
import type { LineCap, LineJoin, Point } from "../types";
import { dragDelta, hasSameParent, translateMatrix } from "./drag";
import { rectFromPoints } from "./rect";
import { resolveCreateRect } from "./create";
import type { CreateInteraction, DragInteraction } from "./types";

const NO_OFFSET: Point = { x: 0, y: 0 };

export type OverlayBoxStyle = "selection" | "drop-target" | "draft";

export interface OverlayBox {
  readonly style: OverlayBoxStyle;
  readonly world: Matrix;
  readonly width: number;
  readonly height: number;
}

export interface OverlayStroke {
  readonly points: readonly number[];
  readonly color: string;
  readonly width: number;
  readonly lineCap: LineCap;
  readonly lineJoin: LineJoin;
}

export interface OverlayDrag {
  readonly ids: readonly string[];
  readonly dx: number;
  readonly dy: number;
  readonly hidesSource: boolean;
}

export interface OverlayScene {
  readonly boxes: readonly OverlayBox[];
  readonly dragged: OverlayDrag | null;
  readonly marquee: Rect | null;
  readonly stroke: OverlayStroke | null;
}

export const EMPTY_OVERLAY: OverlayScene = {
  boxes: [],
  dragged: null,
  marquee: null,
  stroke: null,
};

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

function interactionBoxes(snapshot: EditorSnapshot): readonly OverlayBox[] {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return [];
  const { interaction } = snapshot;
  if (interaction.kind === "drag") {
    return [
      ...selectionBoxes(page, snapshot, interaction),
      ...dropTargetBox(page, interaction),
    ];
  }
  const selection = selectionBoxes(page, snapshot, null);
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

export function buildOverlay(snapshot: EditorSnapshot): OverlayScene {
  return {
    boxes: interactionBoxes(snapshot),
    dragged: draggedContent(snapshot),
    marquee: marqueeRect(snapshot),
    stroke: draftStroke(snapshot),
  };
}
