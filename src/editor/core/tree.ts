import { getNode, type NodeRecord, type PageState } from "./document";
import {
  IDENTITY_MATRIX,
  localMatrix,
  multiplyMatrix,
  type Matrix,
} from "./matrix";
import type { NodeTree, Point } from "./types";

const ORIGIN: Point = { x: 0, y: 0 };

export function getSiblingIds(
  page: PageState,
  node: NodeRecord,
): readonly string[] {
  if (node.parentId === null) return page.rootIds;
  return getNode(page, node.parentId)?.children ?? [];
}

export function collectSubtreeIds(
  page: PageState,
  nodeId: string,
): readonly string[] {
  const node = getNode(page, nodeId);
  if (node === null) return [];
  return [
    nodeId,
    ...node.children.flatMap((childId) => collectSubtreeIds(page, childId)),
  ];
}

export function isSameOrDescendant(
  page: PageState,
  nodeId: string,
  ancestorId: string,
): boolean {
  if (nodeId === ancestorId) return true;
  const node = getNode(page, nodeId);
  if (node === null || node.parentId === null) return false;
  return isSameOrDescendant(page, node.parentId, ancestorId);
}

export function getAbsoluteOffset(
  page: PageState,
  nodeId: string | null,
): Point {
  if (nodeId === null) return ORIGIN;
  const node = getNode(page, nodeId);
  if (node === null) return ORIGIN;
  const parentOffset = getAbsoluteOffset(page, node.parentId);
  return {
    x: parentOffset.x + node.props.x,
    y: parentOffset.y + node.props.y,
  };
}

export function getWorldMatrix(page: PageState, nodeId: string | null): Matrix {
  if (nodeId === null) return IDENTITY_MATRIX;
  const node = getNode(page, nodeId);
  if (node === null) return IDENTITY_MATRIX;
  return multiplyMatrix(
    getWorldMatrix(page, node.parentId),
    localMatrix(node.props.x, node.props.y, node.props.rotation),
  );
}

export function topLevelIds(
  page: PageState,
  ids: readonly string[],
): readonly string[] {
  return ids.filter(
    (id, index) =>
      ids.indexOf(id) === index &&
      !ids.some((other) => other !== id && isSameOrDescendant(page, id, other)),
  );
}

export function insertAllAt<T>(
  items: readonly T[],
  inserted: readonly T[],
  index: number | null,
): readonly T[] {
  if (index === null) return [...items, ...inserted];
  const at = Math.min(Math.max(index, 0), items.length);
  return [...items.slice(0, at), ...inserted, ...items.slice(at)];
}

export function treeToRecords(
  tree: NodeTree,
  parentId: string | null,
): readonly NodeRecord[] {
  const { children, ...data } = tree;
  const record: NodeRecord = {
    ...data,
    parentId,
    children: children.map((child) => child.id),
  };
  return [
    record,
    ...children.flatMap((child) => treeToRecords(child, tree.id)),
  ];
}
