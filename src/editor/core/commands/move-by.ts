import { getNode, getPage, type DocumentState } from "../document";
import { finishEdit, putNode, startEdit } from "./edit";
import { rejected, type CommandResult, type MoveByCommand } from "./types";

export function moveBy(
  doc: DocumentState,
  command: MoveByCommand,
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
          x: node.props.x + command.dx,
          y: node.props.y + command.dy,
        },
      }),
    startEdit(page),
  );
  return finishEdit(doc, edit);
}
