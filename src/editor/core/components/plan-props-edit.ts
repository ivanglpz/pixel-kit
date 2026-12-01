import type { Command, SetPropsCommand } from "../commands/types";
import type { NodeProps } from "../types";
import { parseNodeAddress } from "./address";
import { isOverridableProp, ROOT_ONLY_PROPS } from "./overrides";
import type { InstanceOverride } from "./types";

export type EditableProps = SetPropsCommand["props"];

export type PropsEditPlan =
  | { readonly kind: "ok"; readonly commands: readonly Command[] }
  | { readonly kind: "rejected"; readonly reason: "not-overridable" };

function toOverride(
  path: string,
  key: string,
  props: EditableProps,
): InstanceOverride | null {
  switch (key) {
    case "text":
      return props.text === undefined
        ? null
        : { path, prop: "text", value: props.text };
    case "image":
      return props.image === undefined
        ? null
        : { path, prop: "image", value: props.image };
    case "fillColor":
      return props.fillColor === undefined
        ? null
        : { path, prop: "fillColor", value: props.fillColor };
    case "strokeColor":
      return props.strokeColor === undefined
        ? null
        : { path, prop: "strokeColor", value: props.strokeColor };
    case "visible":
      return props.visible === undefined
        ? null
        : { path, prop: "visible", value: props.visible };
    default:
      return null;
  }
}

export function isVirtualEditable(key: keyof NodeProps | string): boolean {
  return (
    isOverridableProp(key) && !ROOT_ONLY_PROPS.some((prop) => prop === key)
  );
}

export function planPropsEdit(
  pageId: string,
  nodeIds: readonly string[],
  props: EditableProps,
): PropsEditPlan {
  const addresses = nodeIds.map(parseNodeAddress);
  const storedIds = addresses.flatMap((address) =>
    address.kind === "stored" ? [address.id] : [],
  );
  const virtual = addresses.flatMap((address) =>
    address.kind === "instance-child" ? [address] : [],
  );
  const keys = Object.keys(props);
  if (virtual.length > 0 && !keys.every(isVirtualEditable)) {
    return { kind: "rejected", reason: "not-overridable" };
  }
  const instanceIds = virtual
    .map((address) => address.instanceId)
    .filter((id, index, ids) => ids.indexOf(id) === index);
  const overrideCommands = instanceIds.map(
    (instanceId): Command => ({
      kind: "setOverrides",
      pageId,
      instanceId,
      set: virtual
        .filter((address) => address.instanceId === instanceId)
        .flatMap((address) =>
          keys.flatMap((key) => {
            const override = toOverride(address.path, key, props);
            return override === null ? [] : [override];
          }),
        ),
      clear: [],
    }),
  );
  const setCommands: readonly Command[] =
    storedIds.length === 0
      ? []
      : [{ kind: "setProps", pageId, nodeIds: storedIds, props }];
  return { kind: "ok", commands: [...setCommands, ...overrideCommands] };
}
