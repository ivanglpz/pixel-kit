import { getNode, type PageState } from "../document";
import { collectSubtreeIds } from "../tree";
import { findComponent, type ComponentIndex } from "./index-components";
import { MAX_INSTANCE_DEPTH } from "./types";

function nestedComponentIds(
  index: ComponentIndex,
  componentId: string,
): readonly string[] {
  const entry = findComponent(index, componentId);
  if (entry === null) return [];
  const page = index.pages[entry.pageId];
  if (page === undefined) return [];
  return collectSubtreeIds(page, entry.id).flatMap((id) => {
    const node = getNode(page, id);
    return node !== null &&
      node.kind === "INSTANCE" &&
      node.props.instance !== null
      ? [node.props.instance.componentId]
      : [];
  });
}

function dependsOn(
  index: ComponentIndex,
  componentId: string,
  targetId: string,
  trail: readonly string[],
): boolean {
  if (componentId === targetId) return true;
  if (trail.includes(componentId) || trail.length > MAX_INSTANCE_DEPTH) {
    return false;
  }
  return nestedComponentIds(index, componentId).some((nestedId) =>
    dependsOn(index, nestedId, targetId, [...trail, componentId]),
  );
}

export function nestingDepth(
  index: ComponentIndex,
  componentId: string,
  trail: readonly string[],
): number {
  if (trail.includes(componentId) || trail.length > MAX_INSTANCE_DEPTH) {
    return trail.length;
  }
  const nested = nestedComponentIds(index, componentId);
  return (
    1 +
    nested.reduce(
      (deepest, nestedId) =>
        Math.max(
          deepest,
          nestingDepth(index, nestedId, [...trail, componentId]),
        ),
      0,
    )
  );
}

export function hostComponentIds(
  page: PageState,
  nodeId: string | null,
): readonly string[] {
  if (nodeId === null) return [];
  const node = getNode(page, nodeId);
  if (node === null) return [];
  const own =
    node.props.component !== null && node.props.component.kind === "component"
      ? [node.id]
      : [];
  return [...own, ...hostComponentIds(page, node.parentId)];
}

export type PlacementCheck = "ok" | "cycle" | "too-deep";

export function checkInstancePlacement(
  index: ComponentIndex,
  page: PageState,
  parentId: string | null,
  componentIds: readonly string[],
): PlacementCheck {
  const hosts = hostComponentIds(page, parentId);
  const isCycle = componentIds.some((componentId) =>
    hosts.some((hostId) => dependsOn(index, componentId, hostId, [])),
  );
  if (isCycle) return "cycle";
  const isTooDeep = componentIds.some(
    (componentId) =>
      nestingDepth(index, componentId, []) + hosts.length > MAX_INSTANCE_DEPTH,
  );
  return isTooDeep ? "too-deep" : "ok";
}

export function instanceComponentIds(
  page: PageState,
  rootIds: readonly string[],
): readonly string[] {
  return rootIds.flatMap((rootId) =>
    collectSubtreeIds(page, rootId).flatMap((id) => {
      const node = getNode(page, id);
      return node !== null &&
        node.kind === "INSTANCE" &&
        node.props.instance !== null
        ? [node.props.instance.componentId]
        : [];
    }),
  );
}
