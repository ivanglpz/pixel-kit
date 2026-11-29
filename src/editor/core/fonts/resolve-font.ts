import { findFontEntry } from "./font-entry";
import { canonicalFontWeight, resolveFontWeight } from "./font-weight";
import type {
  CatalogFontFamily,
  FontCatalogEntry,
  ResolvedFontFace,
} from "./types";
import type { FontWeight } from "../types";

export const DEFAULT_FONT_FAMILY: CatalogFontFamily = "Roboto";

const FONTS_BASE_PATH = "/fonts";

export function fontFileUrl(entry: FontCatalogEntry, weight: number): string {
  return `${FONTS_BASE_PATH}/${entry.id}/${entry.id}-${weight}.ttf`;
}

export function resolveFontFace(
  family: string,
  weight: FontWeight,
): ResolvedFontFace {
  const entry = findFontEntry(family);
  if (entry === null) return { kind: "unknown", family };
  const resolved = resolveFontWeight(
    entry.weights,
    canonicalFontWeight(weight),
  );
  return {
    kind: "catalog",
    family,
    entry,
    weight: resolved,
    url: fontFileUrl(entry, resolved),
  };
}

export function cssFontWeight(family: string, weight: FontWeight): number {
  const face = resolveFontFace(family, weight);
  return face.kind === "catalog" ? face.weight : canonicalFontWeight(weight);
}
