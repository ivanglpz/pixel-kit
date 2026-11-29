import { findCatalog, ICON_CATALOGS } from "./catalog-lookup";
import { loadIconIndex } from "./catalogs";
import { ICONIFY_VARIANTS } from "./providers/iconify-json";
import { readIconIndex, searchIconIndex } from "./search";
import type { IconCatalog, IconIndex, IconVariant } from "./types";

export interface AgentIcon {
  readonly catalogId: string;
  readonly name: string;
  readonly variants: readonly IconVariant[];
}

export interface AgentIconCatalog {
  readonly catalogId: string;
  readonly name: string;
}

export type AgentIconSearch =
  | { readonly kind: "found"; readonly icons: readonly AgentIcon[] }
  | {
      readonly kind: "unknown-catalog";
      readonly catalogs: readonly AgentIconCatalog[];
    };

export interface AgentIconQuery {
  readonly query: string;
  readonly catalogId: string | null;
  readonly limit: number;
}

function isAgentCatalog(catalog: IconCatalog): boolean {
  return catalog.providerId === "iconify-json";
}

export function listAgentIconCatalogs(): readonly AgentIconCatalog[] {
  return ICON_CATALOGS.filter(isAgentCatalog).map((catalog) => ({
    catalogId: catalog.id,
    name: catalog.name,
  }));
}

function resolveCatalogs(catalogId: string | null): readonly IconCatalog[] {
  if (catalogId === null) return ICON_CATALOGS.filter(isAgentCatalog);
  const catalog = findCatalog(catalogId);
  return catalog !== null && isAgentCatalog(catalog) ? [catalog] : [];
}

export function searchAgentIcons(
  index: IconIndex,
  input: AgentIconQuery,
): AgentIconSearch {
  const catalogs = resolveCatalogs(input.catalogId);
  if (catalogs.length === 0) {
    return { kind: "unknown-catalog", catalogs: listAgentIconCatalogs() };
  }
  const icons = catalogs
    .flatMap((catalog) =>
      searchIconIndex(
        index,
        input.query,
        { kind: "catalog", catalogId: catalog.id },
        input.limit,
      ),
    )
    .flatMap((group) =>
      group.names.map((name) => ({
        catalogId: group.catalogId,
        name,
        variants: ICONIFY_VARIANTS,
      })),
    )
    .slice(0, input.limit);
  return { kind: "found", icons };
}

export async function loadAgentIconIndex(): Promise<IconIndex | null> {
  return readIconIndex(await loadIconIndex());
}
