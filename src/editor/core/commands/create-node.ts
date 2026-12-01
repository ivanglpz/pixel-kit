import { checkInstancePlacement } from "../components/cycles";
import { freshComponentIndex } from "../components/index-components";
import { getNode, getPage, type DocumentState } from "../document";
import { insertAllAt, treeToRecords } from "../tree";
import {
  childrenOf,
  finishEdit,
  putNodes,
  replaceChildren,
  startEdit,
} from "./edit";
import { rejected, type CommandResult, type CreateNodeCommand } from "./types";

export function createNode(
  doc: DocumentState,
  command: CreateNodeCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");

  if (command.parentId !== null) {
    const parent = getNode(page, command.parentId);
    if (parent === null) return rejected("unknown-parent");
    if (parent.kind !== "FRAME") return rejected("parent-not-frame");
    if (parent.props.sourceShapeId !== null)
      return rejected("parent-is-mirror");
  }

  const records = treeToRecords(command.node, command.parentId);
  const placement = checkInstancePlacement(
    freshComponentIndex(doc),
    page,
    command.parentId,
    records.flatMap((record) =>
      record.kind === "INSTANCE" && record.props.instance !== null
        ? [record.props.instance.componentId]
        : [],
    ),
  );
  if (placement !== "ok") return rejected(placement);
  const hasDuplicate = records.some(
    (record, index) =>
      getNode(page, record.id) !== null ||
      records.findIndex((other) => other.id === record.id) !== index,
  );
  if (hasDuplicate) return rejected("duplicate-id");

  const added = putNodes(startEdit(page), records);
  const siblings = insertAllAt(
    childrenOf(added, command.parentId),
    [command.node.id],
    command.index,
  );
  return finishEdit(doc, replaceChildren(added, command.parentId, siblings));
}
