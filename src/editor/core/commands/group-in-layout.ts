import {
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
} from "../document";
import { DEFAULT_NODE_PROPS } from "../factory";
import { LAYOUT_LABEL } from "../labels";
import { topLevelIds } from "../tree";
import {
  childrenOf,
  finishEdit,
  putNode,
  replaceChildren,
  startEdit,
} from "./edit";
import {
  rejected,
  type CommandResult,
  type GroupInLayoutCommand,
} from "./types";

const TRANSPARENT = "transparent";

export function groupInLayout(
  doc: DocumentState,
  command: GroupInLayoutCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");
  if (getNode(page, command.groupId) !== null) return rejected("duplicate-id");

  const nodes = topLevelIds(page, command.nodeIds).flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  if (nodes.length !== topLevelIds(page, command.nodeIds).length) {
    return rejected("unknown-node");
  }

  const [first] = nodes;
  if (first === undefined) return rejected("empty-selection");
  const parentId = first.parentId;
  if (nodes.some((node) => node.parentId !== parentId)) {
    return rejected("different-parents");
  }

  const minX = Math.min(...nodes.map((node) => node.props.x));
  const minY = Math.min(...nodes.map((node) => node.props.y));
  const maxX = Math.max(
    ...nodes.map((node) => node.props.x + node.props.width),
  );
  const maxY = Math.max(
    ...nodes.map((node) => node.props.y + node.props.height),
  );

  const group: NodeRecord = {
    id: command.groupId,
    kind: "FRAME",
    parentId,
    props: {
      ...DEFAULT_NODE_PROPS,
      label: LAYOUT_LABEL,
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      fillColor: TRANSPARENT,
    },
    children: [],
  };

  const edit = startEdit(page);
  const groupedIds = childrenOf(edit, parentId).filter((id) =>
    nodes.some((node) => node.id === id),
  );
  const withChildren = groupedIds.reduce(
    (current, id) => {
      const node = getNode(page, id);
      if (node === null) return current;
      return putNode(current, {
        ...node,
        parentId: command.groupId,
        props: {
          ...node.props,
          x: node.props.x - minX,
          y: node.props.y - minY,
        },
      });
    },
    putNode(edit, { ...group, children: groupedIds }),
  );

  return finishEdit(
    doc,
    replaceChildren(withChildren, parentId, [
      ...childrenOf(withChildren, parentId).filter(
        (id) => !groupedIds.includes(id),
      ),
      command.groupId,
    ]),
  );
}
