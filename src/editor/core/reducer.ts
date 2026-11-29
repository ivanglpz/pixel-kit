import { bindVariable } from "./commands/bind-variable";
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
import { rejected, type Command, type CommandResult } from "./commands/types";
import { setPageVariableMode, syncVariables } from "./commands/variables";
import { getPage, isPagePending, type DocumentState } from "./document";
import { relayoutPage } from "./layout/relayout";
import { syncBindings } from "./variables/resolve";

const PAGE_COMMANDS: readonly Command["kind"][] = [
  "addPage",
  "deletePage",
  "setPage",
  "renamePage",
  "setPageColor",
  "reorderPage",
  "setPageVariableMode",
];

function touchesUnloadedNodes(doc: DocumentState, command: Command): boolean {
  if (PAGE_COMMANDS.includes(command.kind)) return false;
  const page = getPage(doc, command.pageId);
  return page !== null && isPagePending(page);
}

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
    case "bindVariable":
      return bindVariable(doc, command);
    case "setPageVariableMode":
      return setPageVariableMode(doc, command);
    case "syncVariables":
      return syncVariables(doc, command);
  }
}

function syncTargets(
  command: Command,
  changed: readonly string[],
): readonly string[] | null {
  if (command.kind === "setPageVariableMode") return null;
  if (command.kind === "syncVariables") return command.nodeIds;
  return changed;
}

function addIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  return [...current, ...incoming.filter((id) => !current.includes(id))];
}

export function reduceCommand(
  doc: DocumentState,
  command: Command,
): CommandResult {
  if (touchesUnloadedNodes(doc, command)) return rejected("page-not-loaded");
  const result = applyCommand(doc, command);
  if (result.kind === "rejected") return result;

  const synced = syncBindings(
    result.doc,
    command.pageId,
    syncTargets(command, result.changed),
  );
  const changed = addIds(result.changed, synced.changed);
  const relaid = relayoutPage(synced.doc, command.pageId, changed);
  return {
    kind: "ok",
    doc: relaid.doc,
    changed: addIds(changed, relaid.moved),
  };
}
