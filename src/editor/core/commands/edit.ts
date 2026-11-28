import {
  applyNodeChanges,
  getNode,
  type DocumentState,
  type NodeRecord,
  type PageState,
} from "../document";
import type { CommandResult } from "./types";

export interface PageEdit {
  readonly page: PageState;
  readonly touched: readonly string[];
  readonly removed: readonly string[];
}

function addIds(
  current: readonly string[],
  incoming: readonly string[],
): readonly string[] {
  return [...current, ...incoming.filter((id) => !current.includes(id))];
}

export function startEdit(page: PageState): PageEdit {
  return { page, touched: [], removed: [] };
}

export function putNode(edit: PageEdit, record: NodeRecord): PageEdit {
  const previous = getNode(edit.page, record.id);
  return {
    ...edit,
    page: {
      ...edit.page,
      nodes: {
        ...edit.page.nodes,
        [record.id]: { ...record, version: previous?.version ?? 0 },
      },
    },
    touched: addIds(edit.touched, [record.id]),
  };
}

export function putNodes(
  edit: PageEdit,
  records: readonly NodeRecord[],
): PageEdit {
  return records.reduce(putNode, edit);
}

export function dropNodes(edit: PageEdit, ids: readonly string[]): PageEdit {
  return {
    page: {
      ...edit.page,
      nodes: Object.fromEntries(
        Object.entries(edit.page.nodes).filter(([id]) => !ids.includes(id)),
      ),
    },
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
  const parent = getNode(edit.page, parentId);
  if (parent === null) return edit;
  return putNode(edit, { ...parent, children });
}

export function childrenOf(
  edit: PageEdit,
  parentId: string | null,
): readonly string[] {
  if (parentId === null) return edit.page.rootIds;
  return getNode(edit.page, parentId)?.children ?? [];
}

export function finishEdit(doc: DocumentState, edit: PageEdit): CommandResult {
  const upserts = edit.touched.flatMap((id) => {
    const node = getNode(edit.page, id);
    return node === null ? [] : [node];
  });
  const next = applyNodeChanges(doc, edit.page.id, {
    upserts,
    removals: edit.removed,
    rootIds: edit.page.rootIds,
  });
  return { kind: "ok", doc: next, changed: [...edit.touched, ...edit.removed] };
}
