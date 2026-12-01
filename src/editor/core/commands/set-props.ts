import { mergeOverrides } from "../components/overrides";
import type { InstanceOverride, InstanceRef } from "../components/types";
import { getNode, getPage, type DocumentState } from "../document";
import type { NodeProps } from "../types";
import { unbindOverwritten } from "../variables/bindable";
import { finishEdit, putNode, startEdit } from "./edit";
import { rejected, type CommandResult, type SetPropsCommand } from "./types";

function sizeOverrides(
  current: NodeProps,
  props: SetPropsCommand["props"],
): readonly InstanceOverride[] {
  return [
    ...(props.width === undefined || props.width === current.width
      ? []
      : [{ path: "", prop: "width", value: props.width } as const]),
    ...(props.height === undefined || props.height === current.height
      ? []
      : [{ path: "", prop: "height", value: props.height } as const]),
  ];
}

function withSizeOverrides(
  current: NodeProps,
  props: SetPropsCommand["props"],
): InstanceRef | null {
  const instance = current.instance;
  if (props.instance !== undefined) return props.instance;
  const sizes = sizeOverrides(current, props);
  if (instance === null || sizes.length === 0) return instance;
  return {
    ...instance,
    overrides: mergeOverrides(instance.overrides, sizes, []),
  };
}

export function setProps(
  doc: DocumentState,
  command: SetPropsCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");

  const nodes = command.nodeIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  if (nodes.length !== command.nodeIds.length) return rejected("unknown-node");

  const edit = nodes.reduce(
    (current, node) =>
      putNode(current, {
        ...node,
        props: {
          ...node.props,
          ...command.props,
          bindings: unbindOverwritten(node.props, command.props),
          instance: withSizeOverrides(node.props, command.props),
        },
      }),
    startEdit(page),
  );
  return finishEdit(doc, edit);
}
