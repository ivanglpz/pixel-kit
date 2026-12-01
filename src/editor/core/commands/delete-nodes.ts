import {
  freshComponentIndex,
  componentIdsOf,
  instancesOf,
  type ComponentIndex,
} from "../components/index-components";
import {
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
} from "../document";
import { placementOf } from "../matrix";
import {
  collectSubtreeIds,
  getWorldMatrix,
  insertAllAt,
  topLevelIds,
} from "../tree";
import {
  childrenOf,
  dropNodes,
  finishEdit,
  putNodes,
  replaceChildren,
  startEdit,
  type PageEdit,
} from "./edit";
import { rejected, type CommandResult, type DeleteNodesCommand } from "./types";

function hasInstancesOutside(
  index: ComponentIndex,
  nodeId: string,
  removedIds: readonly string[],
): boolean {
  return instancesOf(index, componentIdsOf(index, nodeId)).some(
    (usage) => !removedIds.includes(usage.instanceId),
  );
}

function findTombstones(
  index: ComponentIndex,
  page: PageState,
  subtreeIds: readonly string[],
): readonly string[] {
  const candidates = subtreeIds.filter((id) => {
    const role = getNode(page, id)?.props.component ?? null;
    return (
      role !== null &&
      role.status === "active" &&
      (index.pendingPageIds.length > 0 ||
        hasInstancesOutside(index, id, subtreeIds))
    );
  });
  return candidates.filter(
    (id) =>
      !candidates.some(
        (other) => other !== id && collectSubtreeIds(page, other).includes(id),
      ),
  );
}

function bury(
  page: PageState,
  nodeId: string,
  removedIds: readonly string[],
): NodeRecord | null {
  const node = getNode(page, nodeId);
  const role = node === null ? null : node.props.component;
  if (node === null || role === null) return null;
  const parentGone =
    node.parentId !== null && removedIds.includes(node.parentId);
  const placement = parentGone
    ? placementOf(getWorldMatrix(page, node.id))
    : null;
  return {
    ...node,
    parentId: parentGone ? null : node.parentId,
    props: {
      ...node.props,
      x: placement === null ? node.props.x : placement.x,
      y: placement === null ? node.props.y : placement.y,
      component: { ...role, status: "deleted" },
    },
  };
}

function buryComponents(
  edit: PageEdit,
  page: PageState,
  tombstoneIds: readonly string[],
  removedIds: readonly string[],
): PageEdit {
  const buried = tombstoneIds.flatMap((id) => {
    const record = bury(page, id, removedIds);
    return record === null ? [] : [record];
  });
  if (buried.length === 0) return edit;
  const orphans = buried
    .filter((record) => record.parentId === null)
    .map((record) => record.id)
    .filter((id) => !page.rootIds.includes(id));
  const withRecords = putNodes(edit, buried);
  return orphans.length === 0
    ? withRecords
    : replaceChildren(
        withRecords,
        null,
        insertAllAt(childrenOf(withRecords, null), orphans, null),
      );
}

export function deleteNodes(
  doc: DocumentState,
  command: DeleteNodesCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");
  if (command.nodeIds.some((id) => getNode(page, id) === null)) {
    return rejected("unknown-node");
  }

  const tops = topLevelIds(page, command.nodeIds);
  const subtreeIds = tops.flatMap((id) => collectSubtreeIds(page, id));
  const tombstoneIds = findTombstones(
    freshComponentIndex(doc),
    page,
    subtreeIds,
  );
  const keptIds = tombstoneIds.flatMap((id) => collectSubtreeIds(page, id));
  const removedIds = subtreeIds.filter((id) => !keptIds.includes(id));
  const parentIds = tops
    .map((id) => getNode(page, id)?.parentId ?? null)
    .filter((parentId, index, all) => all.indexOf(parentId) === index);

  const dropped = dropNodes(startEdit(page), removedIds);
  const edit = parentIds.reduce(
    (current, parentId) =>
      replaceChildren(
        current,
        parentId,
        childrenOf(current, parentId).filter((id) => !removedIds.includes(id)),
      ),
    dropped,
  );
  return finishEdit(doc, buryComponents(edit, page, tombstoneIds, removedIds));
}
