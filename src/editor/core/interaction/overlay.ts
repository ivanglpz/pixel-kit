import { getCurrentPage, getNode } from "../document";
import type { Matrix } from "../matrix";
import type { EditorSnapshot } from "../session";
import type { Rect } from "../spatial-index";
import { getWorldMatrix } from "../tree";
import type { LineCap, LineJoin } from "../types";
import { rectFromPoints } from "./rect";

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

function selectionBoxes(snapshot: EditorSnapshot): readonly OverlayBox[] {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return [];
  return snapshot.selectedIds.flatMap((id): readonly OverlayBox[] => {
    const node = getNode(page, id);
    if (node === null) return [];
    return [
      {
        style: "selection",
        world: getWorldMatrix(page, id),
        width: node.props.width,
        height: node.props.height,
      },
    ];
  });
}

function marqueeRect(snapshot: EditorSnapshot): Rect | null {
  const { interaction } = snapshot;
  if (interaction.kind !== "marquee") return null;
  return rectFromPoints(interaction.origin, interaction.current);
}

export function buildOverlay(snapshot: EditorSnapshot): OverlayScene {
  return {
    boxes: selectionBoxes(snapshot),
    marquee: marqueeRect(snapshot),
    stroke: null,
  };
}
