import { CATALOGS } from "./catalogs";
import type { IconCatalog } from "./types";

export const ICON_CATALOGS: readonly IconCatalog[] = CATALOGS;

export function findCatalog(catalogId: string): IconCatalog | null {
  return ICON_CATALOGS.find((catalog) => catalog.id === catalogId) ?? null;
}
