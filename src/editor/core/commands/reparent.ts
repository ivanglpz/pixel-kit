import {
  checkInstancePlacement,
  instanceComponentIds,
} from "../components/cycles";
import { freshComponentIndex } from "../components/index-components";
import {
  getNode,
  getPage,
  type DocumentState,
  type PageState,
} from "../document";
import {
  IDENTITY_MATRIX,
  invertMatrix,
  multiplyMatrix,
  type Matrix,
  placementOf,
} from "../matrix";
import {
  getWorldMatrix,
  insertAllAt,
  isSameOrDescendant,
  topLevelIds,
} from "../tree";
import {
  childrenOf,
  editNode,
  finishEdit,
  putNode,
  replaceChildren,
  startEdit,
  type PageEdit,
} from "./edit";
import {
  rejected,
  type CommandResult,
  type RejectReason,
  type ReparentCommand,
} from "./types";

function detach(edit: PageEdit, nodeId: string): PageEdit {
  const node = editNode(edit, nodeId);
  if (node === null) return edit;
  return replaceChildren(
    edit,
    node.parentId,
    childrenOf(edit, node.parentId).filter((id) => id !== nodeId),
  );
}

function findParentRejection(
  doc: DocumentState,
  page: PageState,
  command: ReparentCommand,
  parentId: string,
): RejectReason | null {
  const parent = getNode(page, parentId);
  if (parent === null) return "unknown-parent";
  if (parent.kind !== "FRAME") return "parent-not-frame";
  if (parent.props.sourceShapeId !== null) return "parent-is-mirror";
  if (command.nodeIds.some((id) => isSameOrDescendant(page, parentId, id))) {
    return "cycle";
  }
  const placement = checkInstancePlacement(
    freshComponentIndex(doc),
    page,
    parentId,
    instanceComponentIds(page, command.nodeIds),
  );
  return placement === "ok" ? null : placement;
}

function findRejection(
  doc: DocumentState,
  page: PageState,
  command: ReparentCommand,
): RejectReason | null {
  if (command.nodeIds.length === 0) return "empty-selection";
  if (command.nodeIds.some((id) => getNode(page, id) === null)) {
    return "unknown-node";
  }
  return command.parentId === null
    ? null
    : findParentRejection(doc, page, command, command.parentId);
}

function relocate(
  page: PageState,
  edit: PageEdit,
  id: string,
  parentId: string | null,
  targetInverse: Matrix,
): PageEdit {
  const node = getNode(page, id);
  if (node === null) return edit;
  const placement = placementOf(
    multiplyMatrix(targetInverse, getWorldMatrix(page, id)),
  );
  return putNode(edit, {
    ...node,
    parentId,
    props: { ...node.props, ...placement },
  });
}

export function reparent(
  doc: DocumentState,
  command: ReparentCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  const rejection = findRejection(doc, page, command);
  if (rejection !== null) return rejected(rejection);

  const movedIds = topLevelIds(page, command.nodeIds).filter(
    (id) => getNode(page, id)?.parentId !== command.parentId,
  );
  if (movedIds.length === 0) return { kind: "ok", doc, changed: [] };

  const targetInverse =
    invertMatrix(getWorldMatrix(page, command.parentId)) ?? IDENTITY_MATRIX;

  const detached = movedIds.reduce(detach, startEdit(page));
  const relocated = movedIds.reduce(
    (current, id) =>
      relocate(page, current, id, command.parentId, targetInverse),
    detached,
  );

  return finishEdit(
    doc,
    replaceChildren(
      relocated,
      command.parentId,
      insertAllAt(
        childrenOf(relocated, command.parentId),
        movedIds,
        command.index,
      ),
    ),
  );
}
