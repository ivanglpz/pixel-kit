import type { NodeProps } from "../types";
import {
  BINDABLE_PROP_TYPES,
  bindingOf,
  TEXT_STYLE_PROPS,
} from "../variables/bindable";
import { normalizeVariableName } from "../variables/parse";
import { findIndexedVariable, resolveBinding } from "../variables/resolve";
import {
  BINDABLE_PROPS,
  type BindableProp,
  type IndexedVariable,
  type VariableBinding,
  type VariableIndex,
  type VariableMode,
  type VariableType,
  type VariableValue,
} from "../variables/types";

export const VARIABLE_REF_KEY = "var";
export const DEFAULT_MODE_REF = "default";
const MAX_VARIABLE_REF_LENGTH = 200;

export interface AgentVariableRef {
  readonly prop: BindableProp;
  readonly variable: string | null;
}

export interface AgentBindingDetails {
  readonly prop: BindableProp;
  readonly variableId: string;
  readonly name: string | null;
  readonly status: "ok" | "missing";
}

export type ModeLookup =
  | { readonly kind: "ok"; readonly modeId: string | null }
  | { readonly kind: "unknown" };

export type VariableRefLookup =
  | { readonly kind: "ok"; readonly variableId: string }
  | { readonly kind: "unknown-variable" }
  | {
      readonly kind: "incompatible-variable";
      readonly type: VariableType;
    };

export function isBindableProp(key: string): key is BindableProp {
  return BINDABLE_PROPS.some((prop) => prop === key);
}

export function readVariableRefValue(
  value: unknown,
): { readonly variable: string | null } | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  if (!Object.hasOwn(value, VARIABLE_REF_KEY)) return null;
  const raw: unknown = Reflect.get(value, VARIABLE_REF_KEY);
  if (raw === null) return { variable: null };
  if (typeof raw !== "string") return null;
  const variable = raw.trim();
  return variable.length === 0 || variable.length > MAX_VARIABLE_REF_LENGTH
    ? null
    : { variable };
}

export function isVariableRefShape(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.hasOwn(value, VARIABLE_REF_KEY)
  );
}

export function withIconVariableRefs(
  refs: readonly AgentVariableRef[],
): readonly AgentVariableRef[] {
  const fill = refs.find((ref) => ref.prop === "fillColor");
  if (fill === undefined || refs.some((ref) => ref.prop === "strokeColor")) {
    return refs;
  }
  return [...refs, { prop: "strokeColor", variable: fill.variable }];
}

function isLive(entry: IndexedVariable): boolean {
  return entry.variable.deletedAt === null;
}

export function findVariableByRef(
  index: VariableIndex,
  ref: string,
): IndexedVariable | null {
  const byId = findIndexedVariable(index, ref);
  if (byId !== null && isLive(byId)) return byId;
  const name = normalizeVariableName(ref);
  if (name === null) return null;
  return (
    Object.values(index.variables).find(
      (entry) => isLive(entry) && entry.variable.name === name,
    ) ?? null
  );
}

export function lookupVariableRef(
  index: VariableIndex,
  prop: BindableProp,
  ref: string,
): VariableRefLookup {
  const entry = findVariableByRef(index, ref);
  if (entry === null) return { kind: "unknown-variable" };
  return BINDABLE_PROP_TYPES[prop] === entry.variable.type
    ? { kind: "ok", variableId: entry.variable.id }
    : { kind: "incompatible-variable", type: entry.variable.type };
}

export function findMode(
  modes: readonly VariableMode[],
  ref: string,
): VariableMode | null {
  const trimmed = ref.trim();
  return (
    modes.find((mode) => mode.id === trimmed) ??
    modes.find((mode) => mode.name.toLowerCase() === trimmed.toLowerCase()) ??
    null
  );
}

export function findModeByRef(index: VariableIndex, ref: string): ModeLookup {
  if (ref.trim().toLowerCase() === DEFAULT_MODE_REF) {
    return { kind: "ok", modeId: null };
  }
  const mode = findMode(
    index.collections.flatMap((collection) => collection.modes),
    ref,
  );
  return mode === null ? { kind: "unknown" } : { kind: "ok", modeId: mode.id };
}

function variableName(index: VariableIndex, variableId: string): string | null {
  const entry = findIndexedVariable(index, variableId);
  return entry === null ? null : entry.variable.name;
}

export function describeBindings(
  props: NodeProps,
  index: VariableIndex,
  modeId: string | null,
): readonly AgentBindingDetails[] {
  return props.bindings.map((binding: VariableBinding) => ({
    prop: binding.prop,
    variableId: binding.variableId,
    name: variableName(index, binding.variableId),
    status: resolveBinding(index, binding, modeId).kind,
  }));
}

function bindingPropFor(prop: string): BindableProp | null {
  if (TEXT_STYLE_PROPS.some((styleProp) => styleProp === prop)) {
    return "textStyle";
  }
  return isBindableProp(prop) ? prop : null;
}

export function boundVariableName(
  props: NodeProps,
  prop: string,
  index: VariableIndex,
): string | null {
  const bindingProp = bindingPropFor(prop);
  if (bindingProp === null) return null;
  const binding = bindingOf(props.bindings, bindingProp);
  if (binding === null) return null;
  return variableName(index, binding.variableId) ?? binding.variableId;
}

export function formatVariableValue(value: VariableValue): string | number {
  switch (value.kind) {
    case "color":
      return value.value;
    case "number":
      return value.value;
    case "textStyle":
      return `${value.value.fontFamily} ${value.value.fontWeight} ${value.value.fontSize}`;
  }
}
