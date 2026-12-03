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
): string | null | undefined {
  return id === null ? null : idMap[id];
}

function mapIds(
  idMap: Readonly<Record<string, string>>,
  ids: readonly string[],
): readonly string[] {
  return ids.flatMap((id) => {
    const mapped = idMap[id];
    return mapped === undefined ? [] : [mapped];
  });
}

function cloneRecord(
  record: NodeRecord,
  idMap: Readonly<Record<string, string>>,
  isTop: boolean,
  command: DuplicateCommand,
): NodeRecord | null {
  const sourceShapeId = record.props.isComponent
    ? record.id
    : record.props.sourceShapeId;
  const id = idMap[record.id];
  const parentId = isTop ? record.parentId : mapId(idMap, record.parentId);
  if (id === undefined || parentId === undefined) return null;
  return {
    id,
    kind: record.kind,
    parentId,
    children: mapIds(idMap, record.children),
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

function toInstance(
  record: NodeRecord,
  command: DuplicateCommand,
): NodeRecord | null {
  const id = command.idMap[record.id];
  if (id === undefined) return null;
  return {
    id,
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
  if (top !== null && isActiveComponent(top)) {
    const instance = toInstance(top, command);
    return instance === null ? [] : [instance];
  }
  return collectSubtreeIds(page, topId).flatMap((id) => {
    const record = getNode(page, id);
    if (record === null) return [];
    const cloned = cloneRecord(record, command.idMap, id === topId, command);
    return cloned === null ? [] : [cloned];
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

  const newIds = mapIds(command.idMap, sourceIds);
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
    const clonedTops = mapIds(
      command.idMap,
      tops.filter((id) => getNode(page, id)?.parentId === parentId),
    );
    return replaceChildren(
      current,
      parentId,
      insertAllAt(childrenOf(current, parentId), clonedTops, null),
    );
  }, added);

  return finishEdit(doc, edit);
}
