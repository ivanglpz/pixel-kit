import {
  applyNodeChanges,
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
} from "../document";
import type { NodeKind, NodeProps } from "../types";
import { BINDABLE_PROP_TYPES, canBindProp } from "./bindable";
import type {
  BindableProp,
  IndexedVariable,
  VariableBinding,
  VariableCollection,
  VariableIndex,
  VariableValue,
} from "./types";

export type BindingResolution =
  | { readonly kind: "ok"; readonly value: VariableValue }
  | { readonly kind: "missing"; readonly name: string | null };

export interface SyncResult {
  readonly doc: DocumentState;
  readonly changed: readonly string[];
}

export function buildVariableIndex(
  collections: readonly VariableCollection[],
): VariableIndex {
  const entries = collections.flatMap((collection) =>
    collection.variables.map((variable): [string, IndexedVariable] => [
      variable.id,
      {
        variable,
        collectionId: collection.id,
        modes: collection.modes,
        defaultModeId: collection.defaultModeId,
      },
    ]),
  );
  return { collections, variables: Object.fromEntries(entries) };
}

export function findIndexedVariable(
  index: VariableIndex,
  variableId: string,
): IndexedVariable | null {
  return Object.hasOwn(index.variables, variableId)
    ? (index.variables[variableId] ?? null)
    : null;
}

function pickModeId(entry: IndexedVariable, modeId: string | null): string {
  return modeId !== null && entry.modes.some((mode) => mode.id === modeId)
    ? modeId
    : entry.defaultModeId;
}

function readModeValue(
  entry: IndexedVariable,
  modeId: string,
): VariableValue | null {
  const { values } = entry.variable;
  if (Object.hasOwn(values, modeId)) return values[modeId] ?? null;
  return Object.hasOwn(values, entry.defaultModeId)
    ? (values[entry.defaultModeId] ?? null)
    : null;
}

export function resolveBinding(
  index: VariableIndex,
  binding: VariableBinding,
  modeId: string | null,
): BindingResolution {
  const entry = findIndexedVariable(index, binding.variableId);
  if (entry === null) return { kind: "missing", name: null };
  const missing: BindingResolution = {
    kind: "missing",
    name: entry.variable.name,
  };
  if (entry.variable.deletedAt !== null) return missing;
  if (BINDABLE_PROP_TYPES[binding.prop] !== entry.variable.type) return missing;
  const value = readModeValue(entry, pickModeId(entry, modeId));
  return value === null ? missing : { kind: "ok", value };
}

function withNumber(
  props: NodeProps,
  prop: Exclude<BindableProp, "fillColor" | "strokeColor" | "textStyle">,
  value: number,
): NodeProps {
  if (props[prop] === value) return props;
  switch (prop) {
    case "borderRadius":
      return { ...props, borderRadius: value };
    case "borderTopLeftRadius":
      return { ...props, borderTopLeftRadius: value };
    case "borderTopRightRadius":
      return { ...props, borderTopRightRadius: value };
    case "borderBottomRightRadius":
      return { ...props, borderBottomRightRadius: value };
    case "borderBottomLeftRadius":
      return { ...props, borderBottomLeftRadius: value };
    case "gap":
      return { ...props, gap: value };
    case "padding":
      return { ...props, padding: value };
    case "paddingTop":
      return { ...props, paddingTop: value };
    case "paddingRight":
      return { ...props, paddingRight: value };
    case "paddingBottom":
      return { ...props, paddingBottom: value };
    case "paddingLeft":
      return { ...props, paddingLeft: value };
  }
}

function withColor(
  props: NodeProps,
  prop: "fillColor" | "strokeColor",
  value: string,
): NodeProps {
  if (props[prop] === value) return props;
  return prop === "fillColor"
    ? { ...props, fillColor: value }
    : { ...props, strokeColor: value };
}

function withValue(
  props: NodeProps,
  prop: BindableProp,
  value: VariableValue,
): NodeProps {
  if (prop === "textStyle") {
    if (value.kind !== "textStyle") return props;
    const style = value.value;
    return props.fontFamily === style.fontFamily &&
      props.fontSize === style.fontSize &&
      props.fontWeight === style.fontWeight
      ? props
      : { ...props, ...style };
  }
  if (prop === "fillColor" || prop === "strokeColor") {
    return value.kind === "color" ? withColor(props, prop, value.value) : props;
  }
  return value.kind === "number" ? withNumber(props, prop, value.value) : props;
}

export function resolveNodeProps(
  kind: NodeKind,
  props: NodeProps,
  index: VariableIndex,
  modeId: string | null,
): NodeProps {
  return props.bindings.reduce((current, binding) => {
    if (!canBindProp(kind, binding.prop)) return current;
    const resolved = resolveBinding(index, binding, modeId);
    return resolved.kind === "ok"
      ? withValue(current, binding.prop, resolved.value)
      : current;
  }, props);
}

function collectSynced(
  page: PageState,
  nodeIds: readonly string[],
  index: VariableIndex,
): readonly NodeRecord[] {
  return nodeIds.flatMap((nodeId) => {
    const node = getNode(page, nodeId);
    if (node === null || node.props.bindings.length === 0) return [];
    const props = resolveNodeProps(
      node.kind,
      node.props,
      index,
      page.variableModeId,
    );
    return props === node.props ? [] : [{ ...node, props }];
  });
}

export function syncBindings(
  doc: DocumentState,
  pageId: string,
  nodeIds: readonly string[] | null,
): SyncResult {
  const page = getPage(doc, pageId);
  if (page === null) return { doc, changed: [] };
  const targets = nodeIds ?? Object.keys(page.nodes);
  const upserts = collectSynced(page, targets, doc.variables);
  if (upserts.length === 0) return { doc, changed: [] };
  return {
    doc: applyNodeChanges(doc, pageId, {
      upserts,
      removals: [],
      rootIds: null,
    }),
    changed: upserts.map((record) => record.id),
  };
}

export function pageHasBindings(page: PageState): boolean {
  return Object.values(page.nodes).some(
    (node) => node.props.bindings.length > 0,
  );
}
