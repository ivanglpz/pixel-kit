import { getNode, getPage, type DocumentState } from "../document";
import {
  BINDABLE_PROP_TYPES,
  bindingOf,
  canBindProp,
  withBinding,
  withoutBinding,
} from "../variables/bindable";
import { findIndexedVariable } from "../variables/resolve";
import type { VariableBinding } from "../variables/types";
import { finishEdit, putNode, startEdit } from "./edit";
import {
  rejected,
  type BindVariableCommand,
  type CommandResult,
  type RejectReason,
} from "./types";

function checkVariable(
  doc: DocumentState,
  command: BindVariableCommand,
): RejectReason | null {
  if (command.variableId === null) return null;
  const entry = findIndexedVariable(doc.variables, command.variableId);
  if (entry === null || entry.variable.deletedAt !== null) {
    return "unknown-variable";
  }
  return BINDABLE_PROP_TYPES[command.prop] === entry.variable.type
    ? null
    : "incompatible-variable";
}

function nextBindings(
  bindings: readonly VariableBinding[],
  command: BindVariableCommand,
): readonly VariableBinding[] {
  const current = bindingOf(bindings, command.prop);
  if (command.variableId === null) {
    return current === null ? bindings : withoutBinding(bindings, command.prop);
  }
  return current !== null && current.variableId === command.variableId
    ? bindings
    : withBinding(bindings, {
        prop: command.prop,
        variableId: command.variableId,
      });
}

export function bindVariable(
  doc: DocumentState,
  command: BindVariableCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");

  const nodes = command.nodeIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  if (nodes.length !== command.nodeIds.length) return rejected("unknown-node");

  const problem = checkVariable(doc, command);
  if (problem !== null) return rejected(problem);
  if (
    command.variableId !== null &&
    nodes.some((node) => !canBindProp(node.kind, command.prop))
  ) {
    return rejected("incompatible-variable");
  }

  const edit = nodes.reduce((current, node) => {
    const bindings = nextBindings(node.props.bindings, command);
    return bindings === node.props.bindings
      ? current
      : putNode(current, { ...node, props: { ...node.props, bindings } });
  }, startEdit(page));
  if (edit.touched.length === 0) return { kind: "ok", doc, changed: [] };
  return finishEdit(doc, edit);
}
