import {
  applyNodeChanges,
  getNode,
  type DocumentState,
  type NodeRecord,
  type PageState,
  type StoredNode,
} from "../document";
import type { CommandResult } from "./types";

export interface PageEdit {
  readonly page: PageState;
  readonly records: Readonly<Record<string, StoredNode>>;
  readonly touched: readonly string[];
  readonly removed: readonly string[];
}

function addIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  const known = Object.fromEntries(current.map((id) => [id, true]));
  return [...current, ...incoming.filter((id) => !Object.hasOwn(known, id))];
}

export function startEdit(page: PageState): PageEdit {
  return { page, records: {}, touched: [], removed: [] };
}

export function editNode(edit: PageEdit, nodeId: string): StoredNode | null {
  if (edit.removed.includes(nodeId)) return null;
  const record = Object.hasOwn(edit.records, nodeId)
    ? edit.records[nodeId]
    : undefined;
  return record === undefined ? getNode(edit.page, nodeId) : record;
}

export function putNodes(
  edit: PageEdit,
  records: readonly NodeRecord[],
): PageEdit {
  const stored = records.map((record): [string, StoredNode] => {
    const existing = editNode(edit, record.id);
    return [
      record.id,
      { ...record, version: existing === null ? 0 : existing.version },
    ];
  });
  return {
    ...edit,
    records: { ...edit.records, ...Object.fromEntries(stored) },
    touched: addIds(
      edit.touched,
      records.map((record) => record.id),
    ),
    removed: edit.removed.filter(
      (id) => !records.some((record) => record.id === id),
    ),
  };
}

export function putNode(edit: PageEdit, record: NodeRecord): PageEdit {
  return putNodes(edit, [record]);
}

export function dropNodes(edit: PageEdit, ids: readonly string[]): PageEdit {
  return {
    ...edit,
    records: Object.fromEntries(
      Object.entries(edit.records).filter(([id]) => !ids.includes(id)),
    ),
    touched: edit.touched.filter((id) => !ids.includes(id)),
    removed: addIds(edit.removed, ids),
  };
}

export function setRootIds(
  edit: PageEdit,
  rootIds: readonly string[],
): PageEdit {
  return { ...edit, page: { ...edit.page, rootIds } };
}

export function replaceChildren(
  edit: PageEdit,
  parentId: string | null,
  children: readonly string[],
): PageEdit {
  if (parentId === null) return setRootIds(edit, children);
  const parent = editNode(edit, parentId);
  if (parent === null) return edit;
  return putNode(edit, { ...parent, children });
}

export function childrenOf(
  edit: PageEdit,
  parentId: string | null,
): readonly string[] {
  if (parentId === null) return edit.page.rootIds;
  return editNode(edit, parentId)?.children ?? [];
}

export function finishEdit(doc: DocumentState, edit: PageEdit): CommandResult {
  const upserts = edit.touched.flatMap((id) => {
    const node = editNode(edit, id);
    return node === null ? [] : [node];
  });
  const next = applyNodeChanges(doc, edit.page.id, {
    upserts,
    removals: edit.removed,
    rootIds: edit.page.rootIds,
  });
  return { kind: "ok", doc: next, changed: [...edit.touched, ...edit.removed] };
}
