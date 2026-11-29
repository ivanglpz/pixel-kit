import type { PageState } from "../core/document";
import { findImageUsages, type ImageUsage } from "../core/asset-usage";
import type { EditorSnapshot } from "../core/session";
import { useCoreSelector } from "./useCoreSelector";

const usagesByPages = new WeakMap<
  readonly PageState[],
  ReadonlyMap<string, ImageUsage>
>();

function selectImageUsages(
  snapshot: EditorSnapshot,
): ReadonlyMap<string, ImageUsage> {
  const { doc } = snapshot;
  const cached = usagesByPages.get(doc.pages);
  if (cached !== undefined) return cached;
  const usages = findImageUsages(doc);
  usagesByPages.set(doc.pages, usages);
  return usages;
}

export function useImageUsages(): ReadonlyMap<string, ImageUsage> {
  return useCoreSelector("doc", selectImageUsages);
}
