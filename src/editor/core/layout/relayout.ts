import {
  applyNodeChanges,
  getNode,
  getPage,
  type DocumentState,
  type NodeRecord,
  type PageState,
} from "../document";
import { layoutSubtree } from "./run";

export interface RelayoutResult {
  readonly doc: DocumentState;
  readonly moved: readonly string[];
}

function getAncestorIds(page: PageState, nodeId: string): readonly string[] {
  const node = getNode(page, nodeId);
  if (node === null || node.parentId === null) return [];
  return [node.parentId, ...getAncestorIds(page, node.parentId)];
}

function uniqueIds(ids: readonly string[]): readonly string[] {
  return ids.filter((id, index) => ids.indexOf(id) === index);
}

function isLayoutNode(page: PageState, nodeId: string): boolean {
  return getNode(page, nodeId)?.props.isLayout === true;
}

function findLayoutRoots(
  page: PageState,
  seedIds: readonly string[],
): readonly string[] {
  const candidates = uniqueIds(
    seedIds.flatMap((id) => [id, ...getAncestorIds(page, id)]),
  ).filter((id) => isLayoutNode(page, id));

  return candidates.filter(
    (id) =>
      !getAncestorIds(page, id).some((ancestorId) =>
        candidates.includes(ancestorId),
      ),
  );
}

export function relayoutPage(
  doc: DocumentState,
  pageId: string,
  changedIds: readonly string[],
): RelayoutResult {
  const page = getPage(doc, pageId);
  if (page === null) return { doc, moved: [] };

  const seedIds = changedIds.filter((id) => getNode(page, id) !== null);
  const upserts: readonly NodeRecord[] = findLayoutRoots(page, seedIds).flatMap(
    (rootId) => layoutSubtree(page, rootId),
  );
  if (upserts.length === 0) return { doc, moved: [] };

  return {
    doc: applyNodeChanges(doc, pageId, {
      upserts,
      removals: [],
      rootIds: null,
    }),
    moved: upserts.map((record) => record.id),
  };
}
