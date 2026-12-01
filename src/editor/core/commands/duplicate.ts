import {
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
} from "../document";
import { collectSubtreeIds, insertAllAt, topLevelIds } from "../tree";
import {
  childrenOf,
  finishEdit,
  putNodes,
  replaceChildren,
  startEdit,
} from "./edit";
import { rejected, type CommandResult, type DuplicateCommand } from "./types";

function mapId(
  idMap: Readonly<Record<string, string>>,
  id: string | null,
): string | null {
  return id === null ? null : idMap[id];
}

function cloneRecord(
  record: NodeRecord,
  idMap: Readonly<Record<string, string>>,
  isTop: boolean,
  command: DuplicateCommand,
): NodeRecord {
  const sourceShapeId = record.props.isComponent
    ? record.id
    : record.props.sourceShapeId;
  return {
    id: idMap[record.id],
    kind: record.kind,
    parentId: isTop ? record.parentId : mapId(idMap, record.parentId),
    children: record.children.map((childId) => idMap[childId]),
    props: {
      ...record.props,
      x: isTop ? record.props.x + command.dx : record.props.x,
      y: isTop ? record.props.y + command.dy : record.props.y,
      sourceShapeId,
      isComponent: false,
      component: null,
    },
  };
}

function isActiveComponent(record: NodeRecord): boolean {
  const role = record.props.component;
  return role !== null && role.kind === "component" && role.status === "active";
}

function toInstance(record: NodeRecord, command: DuplicateCommand): NodeRecord {
  return {
    id: command.idMap[record.id],
    kind: "INSTANCE",
    parentId: record.parentId,
    children: [],
    props: {
      ...record.props,
      x: record.props.x + command.dx,
      y: record.props.y + command.dy,
      isComponent: false,
      sourceShapeId: null,
      component: null,
      instance: { componentId: record.id, overrides: [] },
    },
  };
}

function cloneSubtree(
  page: PageState,
  topId: string,
  command: DuplicateCommand,
): readonly NodeRecord[] {
  const top = getNode(page, topId);
  if (top !== null && isActiveComponent(top)) return [toInstance(top, command)];
  return collectSubtreeIds(page, topId).flatMap((id) => {
    const record = getNode(page, id);
    return record === null
      ? []
      : [cloneRecord(record, command.idMap, id === topId, command)];
  });
}

export function duplicate(
  doc: DocumentState,
  command: DuplicateCommand,
): CommandResult {
  const page = getPage(doc, command.pageId);
  if (page === null) return rejected("unknown-page");
  if (command.nodeIds.length === 0) return rejected("empty-selection");
  if (command.nodeIds.some((id) => getNode(page, id) === null)) {
    return rejected("unknown-node");
  }

  const tops = topLevelIds(page, command.nodeIds);
  const sourceIds = tops.flatMap((id) => collectSubtreeIds(page, id));
  const hasAllIds = sourceIds.every((id) => Object.hasOwn(command.idMap, id));
  if (!hasAllIds) return rejected("missing-id-map");

  const newIds = sourceIds.map((id) => command.idMap[id]);
  const hasClash = newIds.some(
    (id, index) => getNode(page, id) !== null || newIds.indexOf(id) !== index,
  );
  if (hasClash) return rejected("duplicate-id");

  const added = tops.reduce(
    (current, topId) => putNodes(current, cloneSubtree(page, topId, command)),
    startEdit(page),
  );

  const parentIds = tops
    .map((id) => getNode(page, id)?.parentId ?? null)
    .filter((parentId, index, all) => all.indexOf(parentId) === index);
  const edit = parentIds.reduce((current, parentId) => {
    const clonedTops = tops
      .filter((id) => getNode(page, id)?.parentId === parentId)
      .map((id) => command.idMap[id]);
    return replaceChildren(
      current,
      parentId,
      insertAllAt(childrenOf(current, parentId), clonedTops, null),
    );
  }, added);

  return finishEdit(doc, edit);
}
