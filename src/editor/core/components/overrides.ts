import type { NodeKind, NodeProps } from "../types";
import { prefixPath, rebasePath } from "./address";
import type { InstanceOverride, OverridableProp, OverrideKey } from "./types";

export const OVERRIDABLE_PROPS = [
  "text",
  "image",
  "fillColor",
  "strokeColor",
  "visible",
  "width",
  "height",
] as const satisfies readonly OverridableProp[];

export const OVERRIDABLE_BY_KIND: Readonly<
  Record<NodeKind, readonly OverridableProp[]>
> = {
  FRAME: ["fillColor", "strokeColor", "visible"],
  TEXT: ["text", "fillColor", "visible"],
  IMAGE: ["image", "visible"],
  ICON: ["fillColor", "strokeColor", "visible"],
  DRAW: ["strokeColor", "visible"],
  INSTANCE: ["visible"],
};

export function isOverridableOn(kind: NodeKind, prop: string): boolean {
  return OVERRIDABLE_BY_KIND[kind].some((candidate) => candidate === prop);
}

export function isOverridableOnAnyKind(prop: string): boolean {
  return Object.values(OVERRIDABLE_BY_KIND).some((props) =>
    props.some((candidate) => candidate === prop),
  );
}

export function isOverridableProp(prop: string): prop is OverridableProp {
  return OVERRIDABLE_PROPS.some((candidate) => candidate === prop);
}

export function isSameKey(left: OverrideKey, right: OverrideKey): boolean {
  return left.path === right.path && left.prop === right.prop;
}

export function overridesAt(
  overrides: readonly InstanceOverride[],
  path: string,
): readonly InstanceOverride[] {
  return overrides.filter((override) => override.path === path);
}

function withoutBinding(
  props: NodeProps,
  prop: OverridableProp,
): NodeProps["bindings"] {
  return props.bindings.filter((binding) => binding.prop !== prop);
}

export function applyOverride(
  props: NodeProps,
  override: InstanceOverride,
): NodeProps {
  const bindings = withoutBinding(props, override.prop);
  switch (override.prop) {
    case "text":
      return { ...props, bindings, text: override.value };
    case "image":
      return { ...props, bindings, image: override.value };
    case "fillColor":
      return { ...props, bindings, fillColor: override.value };
    case "strokeColor":
      return { ...props, bindings, strokeColor: override.value };
    case "visible":
      return { ...props, bindings, visible: override.value };
    case "width":
      return { ...props, bindings, width: override.value };
    case "height":
      return { ...props, bindings, height: override.value };
  }
}

export function applyOverrides(
  props: NodeProps,
  overrides: readonly InstanceOverride[],
): NodeProps {
  return overrides.reduce(applyOverride, props);
}

export function mergeOverrides(
  current: readonly InstanceOverride[],
  set: readonly InstanceOverride[],
  clear: readonly OverrideKey[],
): readonly InstanceOverride[] {
  const removed = [...set, ...clear];
  return [
    ...current.filter(
      (override) => !removed.some((key) => isSameKey(key, override)),
    ),
    ...set,
  ];
}

function withPath(
  override: InstanceOverride,
  path: string,
): InstanceOverride | null {
  switch (override.prop) {
    case "width":
    case "height":
      return path === ""
        ? { path: "", prop: override.prop, value: override.value }
        : null;
    case "text":
      return { path, prop: override.prop, value: override.value };
    case "image":
      return { path, prop: override.prop, value: override.value };
    case "fillColor":
    case "strokeColor":
      return { path, prop: override.prop, value: override.value };
    case "visible":
      return { path, prop: override.prop, value: override.value };
  }
}

export function rebaseOverrides(
  overrides: readonly InstanceOverride[],
  prefix: string,
): readonly InstanceOverride[] {
  return overrides.flatMap((override): readonly InstanceOverride[] => {
    const path = rebasePath(override.path, prefix);
    if (path === null) return [];
    const rebased = withPath(override, path);
    return rebased === null ? [] : [rebased];
  });
}

export function prefixOverride(
  override: InstanceOverride,
  prefix: string,
): InstanceOverride | null {
  if (override.prop === "width" || override.prop === "height") {
    return prefix === "" ? override : null;
  }
  return withPath(override, prefixPath(prefix, override.path));
}

export interface ComponentLayer {
  readonly path: string;
  readonly namePath: string;
  readonly id: string;
}

export function layerOfPath(
  layers: readonly ComponentLayer[],
  path: string,
): ComponentLayer | null {
  return layers.find((layer) => layer.path === path) ?? null;
}

export function remapOverrides(
  overrides: readonly InstanceOverride[],
  from: readonly ComponentLayer[],
  to: readonly ComponentLayer[],
): readonly InstanceOverride[] {
  return overrides.flatMap((override): readonly InstanceOverride[] => {
    if (layerOfPath(to, override.path) !== null) return [override];
    const source = layerOfPath(from, override.path);
    if (source === null) return [];
    const byName = to.find((layer) => layer.namePath === source.namePath);
    if (byName === undefined) return [];
    const moved = withPath(override, byName.path);
    return moved === null ? [] : [moved];
  });
}

export function joinNamePath(parent: string, name: string): string {
  return parent === "" ? name : `${parent}/${name}`;
}
