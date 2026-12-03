import type { Command } from "../commands/types";
import {
  getNode,
  getPage,
  type DocumentState,
  type PageState,
  type StoredNode,
} from "../document";
import {
  IDENTITY_MATRIX,
  invertMatrix,
  localMatrix,
  multiplyMatrix,
  placementOf,
  roundPlacement,
  transformPoint,
  type Matrix,
} from "../matrix";
import { reduceCommand } from "../reducer";
import { getWorldMatrix, topLevelIds } from "../tree";
import type { Point } from "../types";
import { hasCrossedThreshold } from "./drag";
import { HANDLE_HIT_PIXELS, handleAnchors } from "./transform-handles";
import type {
  ResizeHandle,
  TransformHandle,
  TransformInteraction,
} from "./types";

export const MIN_TRANSFORM_SIZE = 5;
export const ROTATION_SNAP_DEGREES = 15;

export interface TransformBox {
  readonly world: Matrix;
  readonly width: number;
  readonly height: number;
}

interface Extent {
  readonly start: number;
  readonly end: number;
}

interface ResizeRect {
  readonly x: Extent;
  readonly y: Extent;
}

type Gesture =
  | {
      readonly kind: "resize";
      readonly rect: ResizeRect;
      readonly box: TransformBox;
    }
  | {
      readonly kind: "rotate";
      readonly about: Matrix;
      readonly box: TransformBox;
    };

export interface TransformPreview {
  readonly page: PageState;
  readonly changedIds: readonly string[];
  readonly box: TransformBox;
}

const DIRECTIONS: Readonly<Record<ResizeHandle, Point>> = {
  n: { x: 0, y: -1 },
  ne: { x: 1, y: -1 },
  e: { x: 1, y: 0 },
  se: { x: 1, y: 1 },
  s: { x: 0, y: 1 },
  sw: { x: -1, y: 1 },
  w: { x: -1, y: 0 },
  nw: { x: -1, y: -1 },
};

function isBlocked(page: PageState, node: StoredNode): boolean {
  if (!node.props.visible || node.props.isLocked) return true;
  if (node.parentId === null) return false;
  const parent = getNode(page, node.parentId);
  return parent === null ? false : isBlocked(page, parent);
}

export function pickTransformableIds(
  page: PageState,
  selectedIds: readonly string[],
): readonly string[] {
  return topLevelIds(page, selectedIds).filter((id) => {
    const node = getNode(page, id);
    return node !== null && !isBlocked(page, node);
  });
}

export function canRotateNodes(
  page: PageState,
  nodeIds: readonly string[],
): boolean {
  return nodeIds.every((id) => getNode(page, id)?.props.sourceShapeId === null);
}

function worldCorners(node: StoredNode, world: Matrix): readonly Point[] {
  const { width, height } = node.props;
  return [
    transformPoint(world, 0, 0),
    transformPoint(world, width, 0),
    transformPoint(world, width, height),
    transformPoint(world, 0, height),
  ];
}

export function resolveTransformBox(
  page: PageState,
  nodeIds: readonly string[],
): TransformBox | null {
  const nodes = nodeIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  const [node] = nodes;
  if (node === undefined) return null;
  if (nodes.length === 1) {
    return {
      world: getWorldMatrix(page, node.id),
      width: node.props.width,
      height: node.props.height,
    };
  }
  const corners = nodes.flatMap((node) =>
    worldCorners(node, getWorldMatrix(page, node.id)),
  );
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return {
    world: [1, 0, 0, 1, left, top],
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
  };
}

export function hitTransformHandle(
  box: TransformBox,
  canRotate: boolean,
  point: Point,
  scale: number,
): TransformHandle | null {
  const inverse = invertMatrix(box.world);
  if (inverse === null) return null;
  const local = transformPoint(inverse, point.x, point.y);
  const radius = HANDLE_HIT_PIXELS / scale;
  const anchor = handleAnchors(box.width, box.height, canRotate, scale).find(
    (candidate) =>
      Math.hypot(local.x - candidate.x, local.y - candidate.y) <= radius,
  );
  return anchor === undefined ? null : anchor.handle;
}

function extentLength(
  direction: number,
  size: number,
  pointer: number,
  isCentered: boolean,
): number {
  if (direction === 0) return size;
  if (isCentered) {
    return Math.max(MIN_TRANSFORM_SIZE, 2 * direction * (pointer - size / 2));
  }
  return Math.max(
    MIN_TRANSFORM_SIZE,
    direction === 1 ? pointer : size - pointer,
  );
}

function placeExtent(
  direction: number,
  size: number,
  length: number,
  isCentered: boolean,
): Extent {
  if (direction === 0) return { start: 0, end: size };
  if (isCentered) {
    return { start: (size - length) / 2, end: (size + length) / 2 };
  }
  return direction === 1
    ? { start: 0, end: length }
    : { start: size - length, end: size };
}

function resizeGesture(
  box: TransformBox,
  handle: ResizeHandle,
  local: Point,
  isRatio: boolean,
  isCentered: boolean,
): Gesture {
  const direction = DIRECTIONS[handle];
  const lengthX = extentLength(direction.x, box.width, local.x, isCentered);
  const lengthY = extentLength(direction.y, box.height, local.y, isCentered);
  const isCorner = direction.x !== 0 && direction.y !== 0;
  const keepsRatio = isRatio && isCorner && box.width > 0 && box.height > 0;
  const factor = Math.max(lengthX / box.width, lengthY / box.height);
  const finalX = keepsRatio ? box.width * factor : lengthX;
  const finalY = keepsRatio ? box.height * factor : lengthY;
  const rect: ResizeRect = {
    x: placeExtent(direction.x, box.width, finalX, isCentered),
    y: placeExtent(direction.y, box.height, finalY, isCentered),
  };
  return {
    kind: "resize",
    rect,
    box: {
      world: multiplyMatrix(box.world, [
        1,
        0,
        0,
        1,
        rect.x.start,
        rect.y.start,
      ]),
      width: rect.x.end - rect.x.start,
      height: rect.y.end - rect.y.start,
    },
  };
}

function angleOf(center: Point, point: Point): number {
  return (Math.atan2(point.y - center.y, point.x - center.x) * 180) / Math.PI;
}

function rotateGesture(
  box: TransformBox,
  interaction: TransformInteraction,
): Gesture {
  const center = transformPoint(box.world, box.width / 2, box.height / 2);
  const delta =
    angleOf(center, interaction.current) - angleOf(center, interaction.origin);
  const startRotation = placementOf(box.world).rotation;
  const snapped =
    Math.round((startRotation + delta) / ROTATION_SNAP_DEGREES) *
      ROTATION_SNAP_DEGREES -
    startRotation;
  const about = multiplyMatrix(
    localMatrix(center.x, center.y, interaction.shiftKey ? snapped : delta),
    [1, 0, 0, 1, -center.x, -center.y],
  );
  return {
    kind: "rotate",
    about,
    box: { ...box, world: multiplyMatrix(about, box.world) },
  };
}

function resolveGesture(
  box: TransformBox,
  interaction: TransformInteraction,
): Gesture | null {
  if (interaction.handle === "rotate") return rotateGesture(box, interaction);
  const inverse = invertMatrix(box.world);
  if (inverse === null) return null;
  return resizeGesture(
    box,
    interaction.handle,
    transformPoint(inverse, interaction.current.x, interaction.current.y),
    interaction.shiftKey,
    interaction.altKey,
  );
}

function parentInverse(page: PageState, node: StoredNode): Matrix {
  return invertMatrix(getWorldMatrix(page, node.parentId)) ?? IDENTITY_MATRIX;
}

interface ResizedBox {
  readonly width: number;
  readonly height: number;
  readonly relative: Matrix;
}

function resizeNodeBox(
  page: PageState,
  node: StoredNode,
  box: TransformBox,
  boxInverse: Matrix,
  rect: ResizeRect,
): ResizedBox {
  const scaleX = box.width > 0 ? (rect.x.end - rect.x.start) / box.width : 1;
  const scaleY = box.height > 0 ? (rect.y.end - rect.y.start) / box.height : 1;
  const { width, height } = node.props;
  const relative = multiplyMatrix(boxInverse, getWorldMatrix(page, node.id));
  const [cos, sin] = relative;
  const nextWidth = Math.max(
    MIN_TRANSFORM_SIZE,
    width * Math.hypot(scaleX * cos, scaleY * sin),
  );
  const nextHeight = Math.max(
    MIN_TRANSFORM_SIZE,
    height * Math.hypot(scaleX * sin, scaleY * cos),
  );
  const center = transformPoint(relative, width / 2, height / 2);
  const centerX = rect.x.start + center.x * scaleX;
  const centerY = rect.y.start + center.y * scaleY;
  return {
    width: nextWidth,
    height: nextHeight,
    relative: [
      cos,
      sin,
      -sin,
      cos,
      centerX - (cos * nextWidth - sin * nextHeight) / 2,
      centerY - (sin * nextWidth + cos * nextHeight) / 2,
    ],
  };
}

function resizeCommand(
  page: PageState,
  node: StoredNode,
  box: TransformBox,
  boxInverse: Matrix,
  rect: ResizeRect,
): Command {
  const resized = resizeNodeBox(page, node, box, boxInverse, rect);
  const local = placementOf(
    multiplyMatrix(
      parentInverse(page, node),
      multiplyMatrix(box.world, resized.relative),
    ),
  );
  return {
    kind: "setProps",
    pageId: page.id,
    nodeIds: [node.id],
    props: {
      x: local.x,
      y: local.y,
      width: roundPlacement(resized.width),
      height: roundPlacement(resized.height),
    },
  };
}

function rotateCommand(
  page: PageState,
  node: StoredNode,
  about: Matrix,
): Command {
  const local = placementOf(
    multiplyMatrix(
      parentInverse(page, node),
      multiplyMatrix(about, getWorldMatrix(page, node.id)),
    ),
  );
  return {
    kind: "setProps",
    pageId: page.id,
    nodeIds: [node.id],
    props: { x: local.x, y: local.y, rotation: local.rotation },
  };
}

function rotateToCommand(
  page: PageState,
  node: StoredNode,
  degrees: number,
): Command {
  const center = transformPoint(
    getWorldMatrix(page, node.id),
    node.props.width / 2,
    node.props.height / 2,
  );
  const about = multiplyMatrix(
    localMatrix(center.x, center.y, degrees - node.props.rotation),
    [1, 0, 0, 1, -center.x, -center.y],
  );
  return rotateCommand(page, node, about);
}

export function planRotateTo(
  page: PageState,
  selectedIds: readonly string[],
  degrees: number,
): readonly Command[] {
  const nodeIds = pickTransformableIds(page, selectedIds);
  if (!canRotateNodes(page, nodeIds)) return [];
  return nodeIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [rotateToCommand(page, node, degrees)];
  });
}

function commandsFor(
  page: PageState,
  nodeIds: readonly string[],
  box: TransformBox,
  gesture: Gesture,
): readonly Command[] {
  const nodes = nodeIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  if (gesture.kind === "rotate") {
    return nodes.map((node) => rotateCommand(page, node, gesture.about));
  }
  const boxInverse = invertMatrix(box.world) ?? IDENTITY_MATRIX;
  return nodes.map((node) =>
    resizeCommand(page, node, box, boxInverse, gesture.rect),
  );
}

interface TransformPlan {
  readonly commands: readonly Command[];
  readonly box: TransformBox;
}

function planOf(
  page: PageState,
  interaction: TransformInteraction,
): TransformPlan | null {
  const box = resolveTransformBox(page, interaction.nodeIds);
  if (box === null) return null;
  const gesture = resolveGesture(box, interaction);
  if (gesture === null) return null;
  return {
    commands: commandsFor(page, interaction.nodeIds, box, gesture),
    box: gesture.box,
  };
}

export function hasTransformMoved(
  interaction: TransformInteraction,
  current: Point,
  scale: number,
): boolean {
  return (
    interaction.hasMoved ||
    hasCrossedThreshold(interaction.origin, current, scale)
  );
}

export function planTransform(
  page: PageState,
  interaction: TransformInteraction,
): readonly Command[] {
  return planOf(page, interaction)?.commands ?? [];
}

interface PreviewStep {
  readonly doc: DocumentState;
  readonly changedIds: readonly string[];
}

function applyPreview(
  step: PreviewStep | null,
  command: Command,
): PreviewStep | null {
  if (step === null) return null;
  const result = reduceCommand(step.doc, command);
  if (result.kind === "rejected") return null;
  return {
    doc: result.doc,
    changedIds: [...step.changedIds, ...result.changed],
  };
}

export function previewTransform(
  doc: DocumentState,
  page: PageState,
  interaction: TransformInteraction,
): TransformPreview | null {
  if (!interaction.hasMoved) return null;
  const plan = planOf(page, interaction);
  if (plan === null) return null;
  const step = plan.commands.reduce<PreviewStep | null>(applyPreview, {
    doc,
    changedIds: [],
  });
  if (step === null) return null;
  const previewPage = getPage(step.doc, page.id);
  if (previewPage === null) return null;
  return { page: previewPage, changedIds: step.changedIds, box: plan.box };
}
