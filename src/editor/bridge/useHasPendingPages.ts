import { hasPendingPages } from "../core/document";
import type { EditorSnapshot } from "../core/session";
import { useCoreSelector } from "./useCoreSelector";

function selectHasPendingPages(snapshot: EditorSnapshot): boolean {
  return hasPendingPages(snapshot.doc);
}

export function useHasPendingPages(): boolean {
  return useCoreSelector("doc", selectHasPendingPages);
}
