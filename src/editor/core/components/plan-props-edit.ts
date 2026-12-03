import type { Command, SetPropsCommand } from "../commands/types";
import type { NodeProps } from "../types";
import { parseNodeAddress } from "./address";
import { isOverridableOnAnyKind } from "./overrides";
import type { InstanceOverride } from "./types";

export type EditableProps = SetPropsCommand["props"];

export type PropsEditPlan =
  | { readonly kind: "ok"; readonly commands: readonly Command[] }
  | { readonly kind: "rejected"; readonly reason: "not-overridable" };

type OverrideBuilder = (
  path: string,
  props: EditableProps,
) => InstanceOverride | null;

const OVERRIDE_BUILDERS: Readonly<Record<string, OverrideBuilder>> = {
  text: (path, props) =>
    props.text === undefined ? null : { path, prop: "text", value: props.text },
  image: (path, props) =>
    props.image === undefined
      ? null
      : { path, prop: "image", value: props.image },
  fillColor: (path, props) =>
    props.fillColor === undefined
      ? null
      : { path, prop: "fillColor", value: props.fillColor },
  strokeColor: (path, props) =>
    props.strokeColor === undefined
      ? null
      : { path, prop: "strokeColor", value: props.strokeColor },
  visible: (path, props) =>
    props.visible === undefined
      ? null
      : { path, prop: "visible", value: props.visible },
};

function toOverride(
  path: string,
  key: string,
  props: EditableProps,
): InstanceOverride | null {
  const build = Object.hasOwn(OVERRIDE_BUILDERS, key)
    ? OVERRIDE_BUILDERS[key]
    : undefined;
  return build === undefined ? null : build(path, props);
}

export function isVirtualEditable(key: keyof NodeProps | string): boolean {
  return isOverridableOnAnyKind(key);
}

interface VirtualAddress {
  readonly instanceId: string;
  readonly path: string;
}

function overrideCommand(
  pageId: string,
  instanceId: string,
  virtual: readonly VirtualAddress[],
  keys: readonly string[],
  props: EditableProps,
): Command {
  return {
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
  };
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
  const overrideCommands = instanceIds.map((instanceId) =>
    overrideCommand(pageId, instanceId, virtual, keys, props),
  );
  const setCommands: readonly Command[] =
    storedIds.length === 0
      ? []
      : [{ kind: "setProps", pageId, nodeIds: storedIds, props }];
  return { kind: "ok", commands: [...setCommands, ...overrideCommands] };
}
