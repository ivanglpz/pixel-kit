import {
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
  type StoredNode,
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
  type PageEdit,
} from "./edit";
import {
  rejected,
  type CommandResult,
  type GroupInLayoutCommand,
  type RejectReason,
} from "./types";

const TRANSPARENT = "transparent";

function selectNodes(
  page: PageState,
  command: GroupInLayoutCommand,
): readonly StoredNode[] | RejectReason {
  if (command.nodeIds.length === 0) return "empty-selection";
  if (getNode(page, command.groupId) !== null) return "duplicate-id";
  const topIds = topLevelIds(page, command.nodeIds);
  const nodes = topIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node];
  });
  if (nodes.length !== topIds.length) return "unknown-node";
  const [first] = nodes;
  if (first === undefined) return "empty-selection";
  return nodes.some((node) => node.parentId !== first.parentId)
    ? "different-parents"
    : nodes;
}

interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

function boundsOf(nodes: readonly StoredNode[]): Bounds {
  return {
    minX: Math.min(...nodes.map((node) => node.props.x)),
    minY: Math.min(...nodes.map((node) => node.props.y)),
    maxX: Math.max(...nodes.map((node) => node.props.x + node.props.width)),
    maxY: Math.max(...nodes.map((node) => node.props.y + node.props.height)),
  };
}

function groupRecord(
  command: GroupInLayoutCommand,
  parentId: string | null,
  bounds: Bounds,
): NodeRecord {
  return {
    id: command.groupId,
    kind: "FRAME",
    parentId,
    props: {
      ...DEFAULT_NODE_PROPS,
      label: LAYOUT_LABEL,
      x: bounds.minX,
      y: bounds.minY,
      width: bounds.maxX - bounds.minX,
      height: bounds.maxY - bounds.minY,
      fillColor: TRANSPARENT,
    },
    children: [],
  };
}

function nestInGroup(
  page: PageState,
  edit: PageEdit,
  id: string,
  groupId: string,
  bounds: Bounds,
): PageEdit {
  const node = getNode(page, id);
  if (node === null) return edit;
  return putNode(edit, {
    ...node,
    parentId: groupId,
    props: {
      ...node.props,
      x: node.props.x - bounds.minX,
      y: node.props.y - bounds.minY,
    },
  });
}

export function groupInLayout(
  doc: DocumentState,
  command: GroupInLayoutCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const nodes = selectNodes(page, command);
  if (typeof nodes === "string") return rejected(nodes);

  const parentId = nodes[0]?.parentId ?? null;
  const bounds = boundsOf(nodes);
  const group = groupRecord(command, parentId, bounds);
  const edit = startEdit(page);
  const groupedIds = childrenOf(edit, parentId).filter((id) =>
    nodes.some((node) => node.id === id),
  );
  const withChildren = groupedIds.reduce(
    (current, id) => nestInGroup(page, current, id, command.groupId, bounds),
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
