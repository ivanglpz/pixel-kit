import { getNode, getPage, type DocumentState } from "../document";
import { unbindOverwritten } from "../variables/bindable";
import { finishEdit, putNode, startEdit } from "./edit";
import { rejected, type CommandResult, type SetPropsCommand } from "./types";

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
        },
      }),
    startEdit(page),
  );
  return finishEdit(doc, edit);
}
