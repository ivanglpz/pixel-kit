import { getCurrentPage, getNode, type StoredNode } from "../core/document";
import type { EditorSnapshot } from "../core/session";
import { bindingOf } from "../core/variables/bindable";
import type { BindableProp } from "../core/variables/types";
import { MIXED, type MaybeMixed } from "./selectors";
import { useCoreSelector } from "./useCoreSelector";

const SELECTED_NODE_TOPICS = ["doc", "selection"] as const;
const VARIABLE_IDS_SEPARATOR = "\n";

function selectedNodes(snapshot: EditorSnapshot): readonly StoredNode[] {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return [];
  return snapshot.selectedIds.flatMap((nodeId) => {
    const node = getNode(page, nodeId);
    return node === null ? [] : [node];
  });
}

function boundVariableId(node: StoredNode, prop: BindableProp): string | null {
  return bindingOf(node.props.bindings, prop)?.variableId ?? null;
}

function selectSelectedBinding(
  snapshot: EditorSnapshot,
  prop: BindableProp,
): MaybeMixed<string | null> {
  const [first, ...others] = selectedNodes(snapshot);
  if (first === undefined) return null;
  const variableId = boundVariableId(first, prop);
  return others.every((node) => boundVariableId(node, prop) === variableId)
    ? variableId
    : MIXED;
}

function selectSelectedVariableIdsKey(snapshot: EditorSnapshot): string {
  const ids = selectedNodes(snapshot).flatMap((node) =>
    node.props.bindings.map((binding) => binding.variableId),
  );
  return [...new Set(ids)].join(VARIABLE_IDS_SEPARATOR);
}

export function useSelectedBinding(
  prop: BindableProp,
): MaybeMixed<string | null> {
  return useCoreSelector(SELECTED_NODE_TOPICS, (snapshot) =>
    selectSelectedBinding(snapshot, prop),
  );
}

export function useSelectedVariableIds(): readonly string[] {
  const key = useCoreSelector(
    SELECTED_NODE_TOPICS,
    selectSelectedVariableIdsKey,
  );
  return key === "" ? [] : key.split(VARIABLE_IDS_SEPARATOR);
}
