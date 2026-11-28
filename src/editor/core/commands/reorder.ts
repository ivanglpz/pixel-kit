import { getNode, getPage, type DocumentState } from "../document";
import { insertAllAt } from "../tree";
import { childrenOf, finishEdit, replaceChildren, startEdit } from "./edit";
import { rejected, type CommandResult, type ReorderCommand } from "./types";

export function reorder(
  doc: DocumentState,
  command: ReorderCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const node = getNode(page, command.nodeId);
  if (node === null) return rejected("unknown-node");

  const edit = startEdit(page);
  const others = childrenOf(edit, node.parentId).filter(
    (id) => id !== command.nodeId,
  );
  const siblings = insertAllAt(others, [command.nodeId], command.index);
  return finishEdit(doc, replaceChildren(edit, node.parentId, siblings));
}
