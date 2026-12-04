import type { Command } from "../commands/types";
import { getNode, type PageState } from "../document";
import { collectSubtreeIds, topLevelIds } from "../tree";
import type { DragPlan } from "./drag";

export type ArrangeDirection = "front" | "back";

const DUPLICATE_OFFSET = 20;

function siblingIds(page: PageState, parentId: string | null) {
  if (parentId === null) return page.rootIds;
  return getNode(page, parentId)?.children ?? [];
}

function positionOf(page: PageState, nodeId: string) {
  const parentId = getNode(page, nodeId)?.parentId ?? null;
  return {
    parentId,
    index: siblingIds(page, parentId).indexOf(nodeId),
    count: siblingIds(page, parentId).length,
  };
}

export function planDuplicate(
  page: PageState,
  nodeIds: readonly string[],
  createId: () => string,
): DragPlan {
  const tops = topLevelIds(page, nodeIds);
  const idMap = Object.fromEntries(
    tops
      .flatMap((id) => collectSubtreeIds(page, id))
      .map((id): [string, string] => [id, createId()]),
  );
  const resultIds = tops.flatMap((id) => {
    const cloneId = idMap[id];
    return cloneId === undefined ? [] : [cloneId];
  });
  if (tops.length === 0) return { commands: [], resultIds };
  return {
    commands: [
      {
        kind: "duplicate",
        pageId: page.id,
        nodeIds: tops,
        idMap,
        dx: DUPLICATE_OFFSET,
        dy: DUPLICATE_OFFSET,
      },
    ],
    resultIds,
  };
}

export function planArrange(
  page: PageState,
  nodeIds: readonly string[],
  direction: ArrangeDirection,
): readonly Command[] {
  const isFront = direction === "front";
  const ordered = topLevelIds(page, nodeIds)
    .map((id) => ({ id, ...positionOf(page, id) }))
    .filter((entry) => entry.index >= 0)
    .toSorted((a, b) => (isFront ? a.index - b.index : b.index - a.index));
  return ordered.map(
    (entry): Command => ({
      kind: "reorder",
      pageId: page.id,
      nodeId: entry.id,
      index: isFront ? entry.count : 0,
    }),
  );
}

export function selectableRootIds(page: PageState): readonly string[] {
  return page.rootIds.filter((id) => {
    const node = getNode(page, id);
    return node !== null && node.props.visible && !node.props.isLocked;
  });
}
