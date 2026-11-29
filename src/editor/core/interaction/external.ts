import { DEFAULT_NODE_PROPS } from "../factory";
import { KIND_LABELS } from "../labels";
import type { ImageRef, NodeKind, NodeProps, NodeTree, Point } from "../types";

const PASTED_TEXT_WIDTH = 300;
const PASTED_TEXT_LINE_HEIGHT = 35;
const IMAGE_SCALE = 3;
export const ICON_STROKE_COLOR = "#000000";
export const ICON_STROKE_WIDTH = 1;

function buildNode(
  id: string,
  kind: NodeKind,
  props: Partial<NodeProps>,
): NodeTree {
  return {
    id,
    kind,
    parentId: null,
    props: { ...DEFAULT_NODE_PROPS, ...props },
    children: [],
  };
}

export function buildPastedText(id: string, text: string, at: Point): NodeTree {
  return buildNode(id, "TEXT", {
    label: KIND_LABELS.TEXT,
    text,
    x: at.x,
    y: at.y,
    width: PASTED_TEXT_WIDTH,
    height: PASTED_TEXT_LINE_HEIGHT * text.split("\n").length,
  });
}

export function buildUploadedImage(
  id: string,
  image: ImageRef,
  at: Point,
): NodeTree {
  return buildNode(id, "IMAGE", {
    label: KIND_LABELS.IMAGE,
    image,
    x: at.x,
    y: at.y,
    width: image.width / IMAGE_SCALE,
    height: image.height / IMAGE_SCALE,
  });
}

export function buildPastedSvg(
  id: string,
  image: ImageRef,
  at: Point,
): NodeTree {
  return buildNode(id, "ICON", {
    label: image.name,
    image,
    x: at.x,
    y: at.y,
    width: image.width,
    height: image.height,
    strokeColor: ICON_STROKE_COLOR,
    strokeWidth: ICON_STROKE_WIDTH,
  });
}
