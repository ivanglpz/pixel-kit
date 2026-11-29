import type { NodeKind, NodeProps } from "../types";
import type { BindableProp, VariableBinding, VariableType } from "./types";

export const BINDABLE_PROP_TYPES: Readonly<Record<BindableProp, VariableType>> =
  {
    fillColor: "color",
    strokeColor: "color",
    borderRadius: "number",
    borderTopLeftRadius: "number",
    borderTopRightRadius: "number",
    borderBottomRightRadius: "number",
    borderBottomLeftRadius: "number",
    gap: "number",
    padding: "number",
    paddingTop: "number",
    paddingRight: "number",
    paddingBottom: "number",
    paddingLeft: "number",
    textStyle: "textStyle",
  };

export const TEXT_STYLE_PROPS = [
  "fontFamily",
  "fontSize",
  "fontWeight",
] as const;
export type TextStyleProp = (typeof TEXT_STYLE_PROPS)[number];

const TEXT_STYLE_KIND: NodeKind = "TEXT";

export function canBindProp(kind: NodeKind, prop: BindableProp): boolean {
  return prop !== "textStyle" || kind === TEXT_STYLE_KIND;
}

export function bindingOf(
  bindings: readonly VariableBinding[],
  prop: BindableProp,
): VariableBinding | null {
  return bindings.find((binding) => binding.prop === prop) ?? null;
}

export function withoutBinding(
  bindings: readonly VariableBinding[],
  prop: BindableProp,
): readonly VariableBinding[] {
  return bindings.filter((binding) => binding.prop !== prop);
}

export function withBinding(
  bindings: readonly VariableBinding[],
  binding: VariableBinding,
): readonly VariableBinding[] {
  return [...withoutBinding(bindings, binding.prop), binding];
}

function writtenProps(
  current: NodeProps,
  patch: Partial<Omit<NodeProps, "bindings">>,
): readonly string[] {
  return Object.entries(patch).flatMap(([key, value]) =>
    Object.hasOwn(current, key) && Reflect.get(current, key) !== value
      ? [key]
      : [],
  );
}

function isOverwritten(
  binding: VariableBinding,
  written: readonly string[],
): boolean {
  if (binding.prop === "textStyle") {
    return TEXT_STYLE_PROPS.some((prop) => written.includes(prop));
  }
  return written.includes(binding.prop);
}

export function unbindOverwritten(
  current: NodeProps,
  patch: Partial<Omit<NodeProps, "bindings">>,
): readonly VariableBinding[] {
  if (current.bindings.length === 0) return current.bindings;
  const written = writtenProps(current, patch);
  const kept = current.bindings.filter(
    (binding) => !isOverwritten(binding, written),
  );
  return kept.length === current.bindings.length ? current.bindings : kept;
}
