import { getCurrentPage, getNode, type PageState } from "../document";
import type { Matrix } from "../matrix";
import type { EditorSnapshot } from "../session";
import type { Rect } from "../spatial-index";
import { getWorldMatrix } from "../tree";
import type { LineCap, LineJoin } from "../types";
import { hasSameParent, translateMatrix } from "./drag";
import { rectFromPoints } from "./rect";
import { resolveCreateRect } from "./create";
import type { CreateInteraction, DragInteraction } from "./types";

export type OverlayBoxStyle = "selection" | "drop-target" | "ghost" | "draft";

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

export interface OverlayScene {
  readonly boxes: readonly OverlayBox[];
  readonly marquee: Rect | null;
  readonly stroke: OverlayStroke | null;
}

export const EMPTY_OVERLAY: OverlayScene = {
  boxes: [],
  marquee: null,
  stroke: null,
};

function nodeBox(
  page: PageState,
  nodeId: string,
  style: OverlayBoxStyle,
  offset: { readonly x: number; readonly y: number },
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

function dragBoxes(
  page: PageState,
  drag: DragInteraction,
): readonly OverlayBox[] {
  if (!drag.hasMoved) return [];
  const offset = {
    x: drag.current.x - drag.origin.x,
    y: drag.current.y - drag.origin.y,
  };
  const isNewParent =
    drag.dropTargetId !== null &&
    !hasSameParent(page, drag.nodeIds, drag.dropTargetId);
  return [
    ...(isNewParent && drag.dropTargetId !== null
      ? nodeBox(page, drag.dropTargetId, "drop-target", { x: 0, y: 0 })
      : []),
    ...drag.nodeIds.flatMap((id) => nodeBox(page, id, "ghost", offset)),
  ];
}

function interactionBoxes(snapshot: EditorSnapshot): readonly OverlayBox[] {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return [];
  const selection = snapshot.selectedIds.flatMap((id) =>
    nodeBox(page, id, "selection", { x: 0, y: 0 }),
  );
  const { interaction } = snapshot;
  if (interaction.kind === "drag") {
    return [...selection, ...dragBoxes(page, interaction)];
  }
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

export function buildOverlay(snapshot: EditorSnapshot): OverlayScene {
  return {
    boxes: interactionBoxes(snapshot),
    marquee: marqueeRect(snapshot),
    stroke: draftStroke(snapshot),
  };
}
