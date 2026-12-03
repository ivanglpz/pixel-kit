import { getNode, type PageState, type StoredNode } from "./document";
import { effectiveRotation } from "./tree";
import type { NodeKind, Point } from "./types";

const CELL_SIZE = 512;
const DEGREES_TO_RADIANS = Math.PI / 180;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Matrix {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

export interface SpatialEntry {
  readonly id: string;
  readonly kind: NodeKind;
  readonly depth: number;
  readonly order: number;
  readonly ancestorIds: readonly string[];
  readonly isHittable: boolean;
  readonly isMirror: boolean;
  readonly width: number;
  readonly height: number;
  readonly bounds: Rect;
  readonly inverse: Matrix | null;
}

export interface SpatialIndex {
  readonly entries: readonly SpatialEntry[];
  readonly byId: Readonly<Record<string, SpatialEntry>>;
  readonly cells: Readonly<Record<string, readonly string[]>>;
}

interface BuildContext {
  readonly matrix: Matrix;
  readonly depth: number;
  readonly ancestorIds: readonly string[];
  readonly isLocked: boolean;
}

type UnorderedEntry = Omit<SpatialEntry, "order">;

const IDENTITY: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function multiply(left: Matrix, right: Matrix): Matrix {
  return {
    a: left.a * right.a + left.c * right.b,
    b: left.b * right.a + left.d * right.b,
    c: left.a * right.c + left.c * right.d,
    d: left.b * right.c + left.d * right.d,
    e: left.a * right.e + left.c * right.f + left.e,
    f: left.b * right.e + left.d * right.f + left.f,
  };
}

function createLocalMatrix(x: number, y: number, rotation: number): Matrix {
  const radians = rotation * DEGREES_TO_RADIANS;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { a: cos, b: sin, c: -sin, d: cos, e: x, f: y };
}

function invert(matrix: Matrix): Matrix | null {
  const determinant = matrix.a * matrix.d - matrix.b * matrix.c;
  if (determinant === 0) return null;
  return {
    a: matrix.d / determinant,
    b: -matrix.b / determinant,
    c: -matrix.c / determinant,
    d: matrix.a / determinant,
    e: (matrix.c * matrix.f - matrix.d * matrix.e) / determinant,
    f: (matrix.b * matrix.e - matrix.a * matrix.f) / determinant,
  };
}

function transformPoint(matrix: Matrix, point: Point): Point {
  return {
    x: matrix.a * point.x + matrix.c * point.y + matrix.e,
    y: matrix.b * point.x + matrix.d * point.y + matrix.f,
  };
}

function computeBounds(matrix: Matrix, width: number, height: number): Rect {
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ].map((corner) => transformPoint(matrix, corner));
  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: minX,
    y: minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };
}

function entryOf(
  node: StoredNode,
  matrix: Matrix,
  isLocked: boolean,
  context: BuildContext,
): UnorderedEntry {
  return {
    id: node.id,
    kind: node.kind,
    depth: context.depth,
    ancestorIds: context.ancestorIds,
    isHittable: !isLocked,
    isMirror: node.props.sourceShapeId !== null,
    width: node.props.width,
    height: node.props.height,
    bounds: computeBounds(matrix, node.props.width, node.props.height),
    inverse: invert(matrix),
  };
}

function buildNodeEntries(
  page: PageState,
  node: StoredNode,
  context: BuildContext,
): readonly UnorderedEntry[] {
  const matrix = multiply(
    context.matrix,
    createLocalMatrix(
      node.props.x,
      node.props.y,
      effectiveRotation(page, node),
    ),
  );
  const isLocked = context.isLocked || node.props.isLocked;
  return [
    entryOf(node, matrix, isLocked, context),
    ...buildEntries(page, node.children, {
      matrix,
      depth: context.depth + 1,
      ancestorIds: [...context.ancestorIds, node.id],
      isLocked:
        isLocked ||
        node.props.sourceShapeId !== null ||
        node.kind === "INSTANCE",
    }),
  ];
}

function buildEntries(
  page: PageState,
  ids: readonly string[],
  context: BuildContext,
): readonly UnorderedEntry[] {
  return ids.flatMap((id) => {
    const node = getNode(page, id);
    return node === null || !node.props.visible
      ? []
      : buildNodeEntries(page, node, context);
  });
}

function toCellRange(start: number, size: number): readonly number[] {
  const first = Math.floor(start / CELL_SIZE);
  const last = Math.floor((start + size) / CELL_SIZE);
  return Array.from(
    { length: last - first + 1 },
    (_, offset) => first + offset,
  );
}

function toCellKeys(rect: Rect): readonly string[] {
  return toCellRange(rect.x, rect.width).flatMap((column) =>
    toCellRange(rect.y, rect.height).map((row) => `${column},${row}`),
  );
}

export function buildSpatialIndex(page: PageState): SpatialIndex {
  const entries = buildEntries(page, page.rootIds, {
    matrix: IDENTITY,
    depth: 0,
    ancestorIds: [],
    isLocked: false,
  }).map((entry, order): SpatialEntry => ({ ...entry, order }));

  const grouped = Object.groupBy(
    entries.flatMap((entry) =>
      toCellKeys(entry.bounds).map((key) => ({ key, id: entry.id })),
    ),
    (item) => item.key,
  );

  return {
    entries,
    byId: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
    cells: Object.fromEntries(
      Object.entries(grouped).map(([key, items]) => [
        key,
        (items ?? []).map((item) => item.id),
      ]),
    ),
  };
}

function getEntry(index: SpatialIndex, id: string): SpatialEntry | null {
  return Object.hasOwn(index.byId, id) ? (index.byId[id] ?? null) : null;
}

function getCandidates(
  index: SpatialIndex,
  rect: Rect,
): readonly SpatialEntry[] {
  const ids = toCellKeys(rect).flatMap((key) =>
    Object.hasOwn(index.cells, key) ? (index.cells[key] ?? []) : [],
  );
  const unique: Readonly<Record<string, true>> = Object.fromEntries(
    ids.map((id): [string, true] => [id, true]),
  );
  return Object.keys(unique).flatMap((id) => {
    const entry = getEntry(index, id);
    return entry === null ? [] : [entry];
  });
}

function intersects(left: Rect, right: Rect): boolean {
  return (
    left.x <= right.x + right.width &&
    right.x <= left.x + left.width &&
    left.y <= right.y + right.height &&
    right.y <= left.y + left.height
  );
}

function containsPoint(entry: SpatialEntry, point: Point): boolean {
  if (entry.inverse === null) return false;
  const local = transformPoint(entry.inverse, point);
  return (
    local.x >= 0 &&
    local.y >= 0 &&
    local.x <= entry.width &&
    local.y <= entry.height
  );
}

function isInsideFrames(
  index: SpatialIndex,
  entry: SpatialEntry,
  point: Point,
): boolean {
  return entry.ancestorIds.every((ancestorId) => {
    const ancestor = getEntry(index, ancestorId);
    return ancestor === null || containsPoint(ancestor, point);
  });
}

function pointToRect(point: Point): Rect {
  return { x: point.x, y: point.y, width: 0, height: 0 };
}

function pickTopmost(candidates: readonly SpatialEntry[]): SpatialEntry | null {
  return (
    candidates.toSorted((left, right) => right.order - left.order)[0] ?? null
  );
}

export function queryRect(index: SpatialIndex, rect: Rect): readonly string[] {
  return getCandidates(index, rect)
    .filter((entry) => intersects(entry.bounds, rect))
    .toSorted((left, right) => left.order - right.order)
    .map((entry) => entry.id);
}

export function hitTest(index: SpatialIndex, point: Point): string | null {
  const hits = getCandidates(index, pointToRect(point)).filter(
    (entry) =>
      entry.isHittable &&
      containsPoint(entry, point) &&
      isInsideFrames(index, entry, point),
  );
  return pickTopmost(hits)?.id ?? null;
}

export function hitDescendant(
  index: SpatialIndex,
  point: Point,
  ancestorId: string,
  kind: NodeKind,
): string | null {
  const hits = getCandidates(index, pointToRect(point)).filter(
    (entry) =>
      entry.kind === kind &&
      entry.ancestorIds.includes(ancestorId) &&
      containsPoint(entry, point) &&
      isInsideFrames(index, entry, point),
  );
  return pickTopmost(hits)?.id ?? null;
}

export function resolveDropTarget(
  index: SpatialIndex,
  point: Point,
  excludedIds: readonly string[],
): string | null {
  const targets = getCandidates(index, pointToRect(point)).filter(
    (entry) =>
      entry.kind === "FRAME" &&
      entry.isHittable &&
      !entry.isMirror &&
      !excludedIds.includes(entry.id) &&
      !entry.ancestorIds.some((ancestorId) =>
        excludedIds.includes(ancestorId),
      ) &&
      containsPoint(entry, point) &&
      isInsideFrames(index, entry, point),
  );
  const deepest =
    targets.toSorted(
      (left, right) => right.depth - left.depth || right.order - left.order,
    )[0] ?? null;
  return deepest === null ? null : deepest.id;
}
