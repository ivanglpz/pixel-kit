import { getNode, getPage, type DocumentState } from "../document";
import { collectSubtreeIds, topLevelIds } from "../tree";
import {
  childrenOf,
  dropNodes,
  finishEdit,
  replaceChildren,
  startEdit,
} from "./edit";
import { rejected, type CommandResult, type DeleteNodesCommand } from "./types";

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
  const removedIds = tops.flatMap((id) => collectSubtreeIds(page, id));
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
  return finishEdit(doc, edit);
}
