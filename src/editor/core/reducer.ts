import { createNode } from "./commands/create-node";
import { deleteNodes } from "./commands/delete-nodes";
import { duplicate } from "./commands/duplicate";
import { groupInLayout } from "./commands/group-in-layout";
import { moveBy } from "./commands/move-by";
import {
  addPage,
  deletePage,
  renamePage,
  reorderPage,
  setPage,
  setPageColor,
} from "./commands/pages";
import { reorder } from "./commands/reorder";
import { reparent } from "./commands/reparent";
import { setProps } from "./commands/set-props";
import type { Command, CommandResult } from "./commands/types";
import type { DocumentState } from "./document";
import { relayoutPage } from "./layout/relayout";

function applyCommand(doc: DocumentState, command: Command): CommandResult {
  switch (command.kind) {
    case "createNode":
      return createNode(doc, command);
    case "deleteNodes":
      return deleteNodes(doc, command);
    case "setProps":
      return setProps(doc, command);
    case "moveBy":
      return moveBy(doc, command);
    case "reparent":
      return reparent(doc, command);
    case "reorder":
      return reorder(doc, command);
    case "groupInLayout":
      return groupInLayout(doc, command);
    case "duplicate":
      return duplicate(doc, command);
    case "addPage":
      return addPage(doc, command);
    case "deletePage":
      return deletePage(doc, command);
    case "setPage":
      return setPage(doc, command);
    case "renamePage":
      return renamePage(doc, command);
    case "setPageColor":
      return setPageColor(doc, command);
    case "reorderPage":
      return reorderPage(doc, command);
  }
}

export function reduceCommand(
  doc: DocumentState,
  command: Command,
): CommandResult {
  const result = applyCommand(doc, command);
  if (result.kind === "rejected") return result;

  const relaid = relayoutPage(result.doc, command.pageId, result.changed);
  return {
    kind: "ok",
    doc: relaid.doc,
    changed: [
      ...result.changed,
      ...relaid.moved.filter((id) => !result.changed.includes(id)),
    ],
  };
}
