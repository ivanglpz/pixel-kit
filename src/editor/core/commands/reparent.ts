import {
  checkInstancePlacement,
  instanceComponentIds,
} from "../components/cycles";
import { freshComponentIndex } from "../components/index-components";
import { getNode, getPage, type DocumentState } from "../document";
import {
  IDENTITY_MATRIX,
  invertMatrix,
  multiplyMatrix,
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
import { rejected, type CommandResult, type ReparentCommand } from "./types";

function detach(edit: PageEdit, nodeId: string): PageEdit {
  const node = editNode(edit, nodeId);
  if (node === null) return edit;
  return replaceChildren(
    edit,
    node.parentId,
    childrenOf(edit, node.parentId).filter((id) => id !== nodeId),
  );
}

export function reparent(
  doc: DocumentState,
  command: ReparentCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");
  if (command.nodeIds.some((id) => getNode(page, id) === null)) {
    return rejected("unknown-node");
  }

  if (command.parentId !== null) {
    const parent = getNode(page, command.parentId);
    if (parent === null) return rejected("unknown-parent");
    if (parent.kind !== "FRAME") return rejected("parent-not-frame");
    if (parent.props.sourceShapeId !== null)
      return rejected("parent-is-mirror");
    const parentId = command.parentId;
    if (command.nodeIds.some((id) => isSameOrDescendant(page, parentId, id))) {
      return rejected("cycle");
    }
    const placement = checkInstancePlacement(
      freshComponentIndex(doc),
      page,
      parentId,
      instanceComponentIds(page, command.nodeIds),
    );
    if (placement !== "ok") return rejected(placement);
  }

  const movedIds = topLevelIds(page, command.nodeIds).filter(
    (id) => getNode(page, id)?.parentId !== command.parentId,
  );
  if (movedIds.length === 0) return { kind: "ok", doc, changed: [] };

  const targetInverse =
    invertMatrix(getWorldMatrix(page, command.parentId)) ?? IDENTITY_MATRIX;

  const detached = movedIds.reduce(detach, startEdit(page));
  const relocated = movedIds.reduce((current, id) => {
    const node = getNode(page, id);
    if (node === null) return current;
    const placement = placementOf(
      multiplyMatrix(targetInverse, getWorldMatrix(page, id)),
    );
    return putNode(current, {
      ...node,
      parentId: command.parentId,
      props: { ...node.props, ...placement },
    });
  }, detached);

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
