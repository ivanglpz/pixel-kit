import { DEFAULT_NODE_PROPS } from "../factory";
import { KIND_LABELS } from "../labels";
import type { Rect } from "../spatial-index";
import type {
  DrawConfig,
  ImageRef,
  NodeKind,
  NodeProps,
  NodeTree,
  Point,
} from "../types";
import { rectFromPoints } from "./rect";
import type { CreateInteraction, CreateTool } from "./types";

const DEFAULT_BOX_SIZE = 100;
const DEFAULT_TEXT_SIZE = { width: 160, height: 40 } as const;
const MIN_CREATE_PIXELS = 3;
const MIN_DRAW_SIZE = 1;
const ICON_STROKE_COLOR = "#000000";
const ICON_STROKE_WIDTH = 1;

export interface CreateDefaults {
  readonly icon: ImageRef;
}

const TOOL_KINDS: Readonly<Record<CreateTool, NodeKind>> = {
  FRAME: "FRAME",
  IMAGE: "IMAGE",
  TEXT: "TEXT",
  ICON: "ICON",
  DRAW: "DRAW",
};

export function appendDrawPoint(
  points: readonly number[],
  point: Point,
  scale: number,
): readonly number[] {
  const lastX = points[points.length - 2];
  const lastY = points[points.length - 1];
  if (
    lastX !== undefined &&
    lastY !== undefined &&
    Math.hypot(point.x - lastX, point.y - lastY) * scale < 1
  ) {
    return points;
  }
  return [...points, point.x, point.y];
}

export function advanceCreate(
  create: CreateInteraction,
  point: Point,
  scale: number,
): CreateInteraction {
  return {
    ...create,
    current: point,
    points:
      create.tool === "DRAW"
        ? appendDrawPoint(create.points, point, scale)
        : create.points,
  };
}

export function resolveCreateRect(
  interaction: CreateInteraction,
  scale: number,
): Rect {
  const dragged = rectFromPoints(interaction.origin, interaction.current);
  if (Math.max(dragged.width, dragged.height) * scale >= MIN_CREATE_PIXELS) {
    return dragged;
  }
  const size =
    interaction.tool === "TEXT" ? DEFAULT_TEXT_SIZE : defaultBoxSize();
  return { x: interaction.origin.x, y: interaction.origin.y, ...size };
}

function defaultBoxSize() {
  return { width: DEFAULT_BOX_SIZE, height: DEFAULT_BOX_SIZE };
}

function boxProps(
  tool: CreateTool,
  rect: Rect,
  defaults: CreateDefaults,
): NodeProps {
  const base: NodeProps = {
    ...DEFAULT_NODE_PROPS,
    label: KIND_LABELS[TOOL_KINDS[tool]],
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
  };
  if (tool !== "ICON") return base;
  return {
    ...base,
    image: defaults.icon,
    strokeColor: ICON_STROKE_COLOR,
    strokeWidth: ICON_STROKE_WIDTH,
  };
}

function drawProps(points: readonly number[], config: DrawConfig): NodeProps {
  const xs = points.filter((_, index) => index % 2 === 0);
  const ys = points.filter((_, index) => index % 2 === 1);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    ...DEFAULT_NODE_PROPS,
    ...config,
    label: KIND_LABELS.DRAW,
    x: minX,
    y: minY,
    width: Math.max(MIN_DRAW_SIZE, Math.max(...xs) - minX),
    height: Math.max(MIN_DRAW_SIZE, Math.max(...ys) - minY),
    points: points.map((value, index) =>
      index % 2 === 0 ? value - minX : value - minY,
    ),
  };
}

export function buildCreatedNode(
  interaction: CreateInteraction,
  scale: number,
  config: DrawConfig,
  defaults: CreateDefaults,
  id: string,
): NodeTree {
  const props =
    interaction.tool === "DRAW"
      ? drawProps(interaction.points, config)
      : boxProps(
          interaction.tool,
          resolveCreateRect(interaction, scale),
          defaults,
        );
  return {
    id,
    kind: TOOL_KINDS[interaction.tool],
    parentId: null,
    props,
    children: [],
  };
}
