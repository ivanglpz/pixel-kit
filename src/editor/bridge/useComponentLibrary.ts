import { buildComponentIndex } from "../core/components/index-components";
import {
  filterLibrary,
  groupLibrary,
  libraryItems,
  type LibraryGroup,
  type LibraryItem,
} from "../core/components/library";
import { COMPONENT_DRAG_MIME } from "../core/asset-drag";
import type { EditorSnapshot } from "../core/session";
import { useCoreSelector } from "./useCoreSelector";

export type { LibraryGroup, LibraryItem };

export interface ComponentLibrary {
  readonly total: number;
  readonly groups: readonly LibraryGroup[];
  readonly isPending: boolean;
}

function selectLibraryItems(snapshot: EditorSnapshot): readonly LibraryItem[] {
  return libraryItems(buildComponentIndex(snapshot.doc, snapshot.caches));
}

function selectComponentsPagePending(snapshot: EditorSnapshot): boolean {
  return snapshot.doc.pages.some(
    (page) => page.role === "components" && page.status === "pending",
  );
}

export function useComponentLibrary(query: string): ComponentLibrary {
  const items = useCoreSelector("doc", selectLibraryItems);
  const isPending = useCoreSelector("doc", selectComponentsPagePending);

  return {
    total: items.length,
    groups: groupLibrary(filterLibrary(items, query)),
    isPending,
  };
}

export function writeComponentDrag(
  dataTransfer: DataTransfer,
  componentId: string,
) {
  dataTransfer.setData(COMPONENT_DRAG_MIME, componentId);
  Object.assign(dataTransfer, { effectAllowed: "copy" });
}
