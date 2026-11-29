import { findImageUsages, type ImageUsage } from "../core/asset-usage";
import type { EditorSnapshot } from "../core/session";
import { useCoreSelector } from "./useCoreSelector";

function selectPages(snapshot: EditorSnapshot) {
  return snapshot.doc.pages;
}

export function useImageUsages(): ReadonlyMap<string, ImageUsage> {
  const pages = useCoreSelector("doc", selectPages);
  return findImageUsages(pages);
}
