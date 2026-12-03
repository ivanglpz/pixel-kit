import { getNode, type NodeRecord, type PageState } from "../document";
import {
  computeFlex,
  resolveFlexContainer,
  type FlexChild,
  type FlexPlacement,
} from "./flex";

function toFlexChild(node: NodeRecord): FlexChild {
  return {
    id: node.id,
    width: node.props.width,
    height: node.props.height,
    fillContainerWidth: node.props.fillContainerWidth,
    fillContainerHeight: node.props.fillContainerHeight,
    minWidth: node.props.minWidth,
    maxWidth: node.props.maxWidth,
    minHeight: node.props.minHeight,
    maxHeight: node.props.maxHeight,
  };
}

function applyPlacement(
  node: NodeRecord,
  placements: readonly FlexPlacement[],
): NodeRecord {
  const placement =
    placements.find((candidate) => candidate.id === node.id) ?? null;
  if (placement === null) return node;
  return {
    ...node,
    props: {
      ...node.props,
      x: placement.x,
      y: placement.y,
      width: placement.width,
      height: placement.height,
    },
  };
}

function hasMoved(before: NodeRecord, after: NodeRecord): boolean {
  return (
    before.props.x !== after.props.x ||
    before.props.y !== after.props.y ||
    before.props.width !== after.props.width ||
    before.props.height !== after.props.height
  );
}

function getChildren(page: PageState, node: NodeRecord): readonly NodeRecord[] {
  return node.children.flatMap((childId) => {
    const child = getNode(page, childId);
    return child === null ? [] : [child];
  });
}

function layoutChildren(
  page: PageState,
  node: NodeRecord,
): readonly NodeRecord[] {
  const children = getChildren(page, node);
  if (!node.props.isLayout || children.length === 0) return children;

  const container = resolveFlexContainer(node.props);
  if (container === null) return children;

  const placements = computeFlex(container, children.map(toFlexChild));
  return children.map((child) => applyPlacement(child, placements));
}

function layoutNode(page: PageState, node: NodeRecord): readonly NodeRecord[] {
  const before = getChildren(page, node);
  const after = layoutChildren(page, node);
  const moved = after.filter((child, index) => {
    const prior = before[index];
    return prior !== undefined && hasMoved(prior, child);
  });
  return [...moved, ...after.flatMap((child) => layoutNode(page, child))];
}

export function layoutSubtree(
  page: PageState,
  rootId: string,
): readonly NodeRecord[] {
  const root = getNode(page, rootId);
  if (root === null) return [];
  return layoutNode(page, root);
}
