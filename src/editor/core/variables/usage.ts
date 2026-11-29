import type { DocumentState, PageState } from "../document";
import { resolveBinding } from "./resolve";
import type { VariableBinding, VariableIndex } from "./types";

export interface BrokenBinding {
  readonly nodeId: string;
  readonly binding: VariableBinding;
}

export function countVariableUsage(
  doc: DocumentState,
  variableId: string,
): number {
  return doc.pages
    .flatMap((page) => Object.values(page.nodes))
    .filter((node) =>
      node.props.bindings.some((binding) => binding.variableId === variableId),
    ).length;
}

export function findBrokenBindings(
  page: PageState,
  index: VariableIndex,
): readonly BrokenBinding[] {
  return Object.values(page.nodes).flatMap((node) =>
    node.props.bindings
      .filter(
        (binding) =>
          resolveBinding(index, binding, page.variableModeId).kind ===
          "missing",
      )
      .map((binding) => ({ nodeId: node.id, binding })),
  );
}
