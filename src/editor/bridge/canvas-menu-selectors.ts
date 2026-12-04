import { getCurrentPage, getNode } from "../core/document";
import type { EditorSnapshot } from "../core/session";
import { isInstanceChildId } from "../core/components/address";

function selectedProps(snapshot: EditorSnapshot) {
  const page = getCurrentPage(snapshot.doc);
  if (page === null) return [];
  return snapshot.selectedIds.flatMap((id) => {
    const node = getNode(page, id);
    return node === null ? [] : [node.props];
  });
}

export function selectAllSelectedLocked(snapshot: EditorSnapshot): boolean {
  const props = selectedProps(snapshot);
  return props.length > 0 && props.every((entry) => entry.isLocked);
}

export function selectAllSelectedHidden(snapshot: EditorSnapshot): boolean {
  const props = selectedProps(snapshot);
  return props.length > 0 && props.every((entry) => !entry.visible);
}

export function selectHasInstanceChildSelected(
  snapshot: EditorSnapshot,
): boolean {
  return snapshot.selectedIds.some(isInstanceChildId);
}

export function selectSingleSelectedId(
  snapshot: EditorSnapshot,
): string | null {
  const [only, ...rest] = snapshot.selectedIds;
  return only === undefined || rest.length > 0 ? null : only;
}

export function selectSingleSelectedIsFrame(snapshot: EditorSnapshot): boolean {
  const id = selectSingleSelectedId(snapshot);
  const page = getCurrentPage(snapshot.doc);
  if (id === null || page === null) return false;
  return getNode(page, id)?.kind === "FRAME";
}
