import { isTombstone } from "../core/components/tombstone";
import { getNode, type PageState } from "../core/document";

export const LAYER_ROW_HEIGHT = 28;
export const LAYER_INDENT_PX = 12;

export interface FlatLayer {
  readonly id: string;
  readonly parentId: string | null;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly isExpanded: boolean;
  readonly isLockedByParent: boolean;
  readonly isHiddenByParent: boolean;
}

export interface LayerDrop {
  readonly index: number;
  readonly top: number;
  readonly depth: number;
  readonly isCurrent: boolean;
}

interface Inheritance {
  readonly depth: number;
  readonly isLockedByParent: boolean;
  readonly isHiddenByParent: boolean;
}

interface PositionedRow {
  readonly row: FlatLayer;
  readonly position: number;
}

const ROOT_INHERITANCE: Inheritance = {
  depth: 0,
  isLockedByParent: false,
  isHiddenByParent: false,
};

function ancestorIdsOf(page: PageState, nodeId: string): readonly string[] {
  const parentId = getNode(page, nodeId)?.parentId ?? null;
  return parentId === null ? [] : [parentId, ...ancestorIdsOf(page, parentId)];
}

export function selectionAncestorIds(
  page: PageState,
  selectedIds: readonly string[],
): readonly string[] {
  return selectedIds.flatMap((selectedId) => ancestorIdsOf(page, selectedId));
}

interface FlattenContext {
  readonly page: PageState;
  readonly collapsedIds: readonly string[];
  readonly forcedOpenIds: readonly string[];
}

interface InheritingNode {
  readonly kind: string;
  readonly props: {
    readonly isLocked: boolean;
    readonly visible: boolean;
  };
}

function isShownNode(page: PageState, nodeId: string): boolean {
  const node = getNode(page, nodeId);
  return node !== null && !isTombstone(node);
}

function childInheritance(
  inherited: Inheritance,
  node: InheritingNode,
): Inheritance {
  return {
    depth: inherited.depth + 1,
    isLockedByParent:
      inherited.isLockedByParent ||
      node.props.isLocked ||
      node.kind === "INSTANCE",
    isHiddenByParent: inherited.isHiddenByParent || !node.props.visible,
  };
}

function visitLayer(
  context: FlattenContext,
  nodeId: string,
  inherited: Inheritance,
): readonly FlatLayer[] {
  const node = getNode(context.page, nodeId);
  if (node === null || isTombstone(node)) return [];

  const shownChildren = node.children.filter((childId) =>
    isShownNode(context.page, childId),
  );
  const hasChildren = shownChildren.length > 0;
  const isExpanded =
    hasChildren &&
    (context.forcedOpenIds.includes(nodeId) ||
      !context.collapsedIds.includes(nodeId));
  const row: FlatLayer = {
    id: nodeId,
    parentId: node.parentId,
    depth: inherited.depth,
    hasChildren,
    isExpanded,
    isLockedByParent: inherited.isLockedByParent,
    isHiddenByParent: inherited.isHiddenByParent,
  };
  if (!isExpanded) return [row];

  const inheritance = childInheritance(inherited, node);
  return [
    row,
    ...shownChildren.flatMap((childId) =>
      visitLayer(context, childId, inheritance),
    ),
  ];
}

export function flattenLayers(
  page: PageState,
  collapsedIds: readonly string[],
  forcedOpenIds: readonly string[],
): readonly FlatLayer[] {
  const context: FlattenContext = { page, collapsedIds, forcedOpenIds };
  return page.rootIds.flatMap((rootId) =>
    visitLayer(context, rootId, ROOT_INHERITANCE),
  );
}

function blockEnd(rows: readonly FlatLayer[], position: number): number {
  const depth = rows[position]?.depth;
  if (depth === undefined) return rows.length;
  const next = rows.findIndex(
    (row, candidate) => candidate > position && row.depth <= depth,
  );
  return next === -1 ? rows.length : next;
}

export function findLayerDrop(
  rows: readonly FlatLayer[],
  draggedId: string,
  pointerY: number,
): LayerDrop | null {
  const dragged = rows.find((row) => row.id === draggedId);
  if (dragged === undefined) return null;

  const siblings: readonly PositionedRow[] = rows
    .map((row, position) => ({ row, position }))
    .filter(({ row }) => row.parentId === dragged.parentId);
  const others = siblings.filter(({ row }) => row.id !== draggedId);
  const last = others.at(-1);
  if (last === undefined) return null;

  const index = others.filter(
    ({ position }) => (position + 0.5) * LAYER_ROW_HEIGHT < pointerY,
  ).length;
  const target = others.at(index);
  const topPosition =
    target === undefined ? blockEnd(rows, last.position) : target.position;

  return {
    index,
    top: topPosition * LAYER_ROW_HEIGHT,
    depth: dragged.depth,
    isCurrent: siblings.findIndex(({ row }) => row.id === draggedId) === index,
  };
}
