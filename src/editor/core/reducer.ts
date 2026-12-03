import { bindVariable } from "./commands/bind-variable";
import {
  addVariant,
  detachInstance,
  ensureComponentsPage,
  insertInstance,
  makeComponent,
  resetOverrides,
  restoreComponent,
  setInstanceVariant,
  setOverrides,
  swapInstance,
  syncInstancesCommand,
} from "./commands/components";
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
import { isInstanceChildId } from "./components/address";
import { getPage, isPagePending, type DocumentState } from "./document";
import { relayoutPage } from "./layout/relayout";
import { syncBindings } from "./variables/resolve";

type CommandMap = { readonly [C in Command as C["kind"]]: C };

type CommandHandlers = {
  readonly [K in keyof CommandMap]: (
    doc: DocumentState,
    command: CommandMap[K],
  ) => CommandResult;
};

type TargetResolvers = {
  readonly [K in keyof CommandMap]: (
    command: CommandMap[K],
  ) => readonly string[];
};

const PAGE_COMMANDS: readonly Command["kind"][] = [
  "addPage",
  "deletePage",
  "setPage",
  "renamePage",
  "setPageColor",
  "reorderPage",
  "setPageVariableMode",
  "ensureComponentsPage",
];

const COMMAND_HANDLERS: CommandHandlers = {
  createNode,
  deleteNodes,
  setProps,
  moveBy,
  reparent,
  reorder,
  groupInLayout,
  duplicate,
  addPage,
  deletePage,
  setPage,
  renamePage,
  setPageColor,
  reorderPage,
  bindVariable,
  setPageVariableMode,
  syncVariables,
  makeComponent,
  ensureComponentsPage,
  addVariant,
  insertInstance,
  setOverrides,
  resetOverrides,
  swapInstance,
  setInstanceVariant,
  detachInstance,
  restoreComponent,
  syncInstances: syncInstancesCommand,
};

function noTargets(): readonly string[] {
  return [];
}

function parentTarget(command: {
  readonly parentId: string | null;
}): readonly string[] {
  return command.parentId === null ? [] : [command.parentId];
}

function nodeListTargets(command: {
  readonly nodeIds: readonly string[];
}): readonly string[] {
  return command.nodeIds;
}

function singleNodeTarget(command: {
  readonly nodeId: string;
}): readonly string[] {
  return [command.nodeId];
}

function reparentTargets(command: CommandMap["reparent"]): readonly string[] {
  return command.parentId === null
    ? command.nodeIds
    : [...command.nodeIds, command.parentId];
}

const TARGET_RESOLVERS: TargetResolvers = {
  createNode: parentTarget,
  insertInstance: parentTarget,
  reparent: reparentTargets,
  deleteNodes: nodeListTargets,
  setProps: nodeListTargets,
  moveBy: nodeListTargets,
  groupInLayout: nodeListTargets,
  duplicate: nodeListTargets,
  bindVariable: nodeListTargets,
  reorder: singleNodeTarget,
  makeComponent: singleNodeTarget,
  addPage: noTargets,
  addVariant: noTargets,
  deletePage: noTargets,
  detachInstance: noTargets,
  ensureComponentsPage: noTargets,
  renamePage: noTargets,
  reorderPage: noTargets,
  resetOverrides: noTargets,
  restoreComponent: noTargets,
  setInstanceVariant: noTargets,
  setOverrides: noTargets,
  setPage: noTargets,
  setPageColor: noTargets,
  setPageVariableMode: noTargets,
  swapInstance: noTargets,
  syncInstances: noTargets,
  syncVariables: noTargets,
};

function targetIds<K extends keyof CommandMap>(
  kind: K,
  command: CommandMap[K],
): readonly string[] {
  return TARGET_RESOLVERS[kind](command);
}

function touchesInstanceChildren(command: Command): boolean {
  return targetIds(command.kind, command).some(isInstanceChildId);
}

function touchesUnloadedNodes(doc: DocumentState, command: Command): boolean {
  if (PAGE_COMMANDS.includes(command.kind)) return false;
  const page = getPage(doc, command.pageId);
  return page !== null && isPagePending(page);
}

function applyCommand<K extends keyof CommandMap>(
  doc: DocumentState,
  kind: K,
  command: CommandMap[K],
): CommandResult {
  return COMMAND_HANDLERS[kind](doc, command);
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
  if (touchesInstanceChildren(command)) {
    return rejected("instance-child-locked");
  }
  const result = applyCommand(doc, command.kind, command);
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
