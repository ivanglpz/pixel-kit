import {
  getCurrentPage,
  getNode,
  type PageState,
  type StoredNode,
} from "../core/document";
import { DEFAULT_NODE_PROPS } from "../core/factory";
import type { EditorSnapshot } from "../core/session";
import type { NodeKind, NodeProps } from "../core/types";

const NO_IDS: readonly string[] = [];

export function selectPages(snapshot: EditorSnapshot): readonly PageState[] {
  return snapshot.doc.pages;
}

export function selectCurrentPageId(snapshot: EditorSnapshot): string | null {
  return snapshot.doc.currentPageId;
}

export function selectPageById(
  snapshot: EditorSnapshot,
  pageId: string,
): PageState | null {
  return snapshot.doc.pages.find((page) => page.id === pageId) ?? null;
}

export function selectPageColor(snapshot: EditorSnapshot): string | null {
  return getCurrentPage(snapshot.doc)?.color ?? null;
}

export function selectRootIds(snapshot: EditorSnapshot): readonly string[] {
  return getCurrentPage(snapshot.doc)?.rootIds ?? NO_IDS;
}

export function selectNodeById(
  snapshot: EditorSnapshot,
  nodeId: string,
): StoredNode | null {
  const page = getCurrentPage(snapshot.doc);
  return page === null ? null : getNode(page, nodeId);
}

export function selectSelectedIds(snapshot: EditorSnapshot): readonly string[] {
  return snapshot.selectedIds;
}

export function selectFirstSelectedId(snapshot: EditorSnapshot): string | null {
  return snapshot.selectedIds[0] ?? null;
}

export function isNodeSelected(
  snapshot: EditorSnapshot,
  nodeId: string,
): boolean {
  return snapshot.selectedIds.includes(nodeId);
}

function hasAncestor(
  page: PageState,
  node: StoredNode,
  ancestorId: string,
): boolean {
  if (node.parentId === null) return false;
  if (node.parentId === ancestorId) return true;
  const parent = getNode(page, node.parentId);
  return parent === null ? false : hasAncestor(page, parent, ancestorId);
}

export function hasSelectedDescendant(
  snapshot: EditorSnapshot,
  nodeId: string,
): boolean {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return false;
  return snapshot.selectedIds.some((selectedId) => {
    const selected = getNode(page, selectedId);
    return selected === null ? false : hasAncestor(page, selected, nodeId);
  });
}

export function selectTool(snapshot: EditorSnapshot): EditorSnapshot["tool"] {
  return snapshot.tool;
}

export function selectDrawConfig(
  snapshot: EditorSnapshot,
): EditorSnapshot["drawConfig"] {
  return snapshot.drawConfig;
}

function selectFirstSelectedNode(snapshot: EditorSnapshot): StoredNode | null {
  const firstId = snapshot.selectedIds[0] ?? null;
  return firstId === null ? null : selectNodeById(snapshot, firstId);
}

export function selectSelectedProps(snapshot: EditorSnapshot): NodeProps {
  return selectFirstSelectedNode(snapshot)?.props ?? DEFAULT_NODE_PROPS;
}

export function selectSelectedKind(snapshot: EditorSnapshot): NodeKind | null {
  return selectFirstSelectedNode(snapshot)?.kind ?? null;
}

export function selectSelectedCount(snapshot: EditorSnapshot): number {
  return snapshot.selectedIds.length;
}
