import { FONT_ALIASES, FONT_CATALOG } from "./font-catalog.data";
import type { FontCatalogEntry } from "./types";

const CATALOG: readonly FontCatalogEntry[] = FONT_CATALOG;

export function findFontEntry(family: string): FontCatalogEntry | null {
  const direct = CATALOG.find((entry) => entry.family === family);
  if (direct !== undefined) return direct;
  const alias = FONT_ALIASES.find((candidate) => candidate.family === family);
  if (alias === undefined) return null;
  return CATALOG.find((entry) => entry.id === alias.target) ?? null;
}
