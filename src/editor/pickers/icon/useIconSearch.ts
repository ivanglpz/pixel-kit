import type { RecentIcon } from "./recent-icons";
import { GROUP_PREVIEW_LIMIT, ICON_SEARCH_DEBOUNCE_MS } from "./constants";
import { catalogsFor } from "@/editor/icon-catalogs/registry";
import { normalizeQuery, searchIconIndex } from "@/editor/icon-catalogs/search";
import {
  isIconVariant,
  type CatalogFilter,
  type IconIndex,
} from "@/editor/icon-catalogs/types";
import type { PickerGroup, PickerItem } from "@/editor/hooks/list/virtual-grid";
import { useDebouncedValue } from "@/editor/hooks/useDebouncedValue";
import { useIconIndex } from "./useIconIndex";
import { useRecentIcons } from "./useRecentIcons";

export const RECENT_GROUP_ID = "recent";

export type IconSearchResult =
  | { readonly kind: "loading" }
  | { readonly kind: "error"; readonly retry: () => void }
  | {
      readonly kind: "ready";
      readonly query: string | null;
      readonly groups: readonly PickerGroup[];
    };

function recentItems(
  index: IconIndex,
  recentIcons: readonly RecentIcon[],
  filter: CatalogFilter,
): readonly PickerItem[] {
  const catalogIds = catalogsFor(filter).map((catalog) => catalog.id);
  return recentIcons.flatMap((icon) => {
    const entry = index.catalogs.find(
      (candidate) => candidate.id === icon.catalogId,
    );
    if (
      entry === undefined ||
      !catalogIds.includes(icon.catalogId) ||
      !isIconVariant(icon.variant) ||
      !entry.names.includes(icon.name)
    ) {
      return [];
    }
    return [
      { catalogId: icon.catalogId, name: icon.name, variant: icon.variant },
    ];
  });
}

function searchGroups(
  index: IconIndex,
  text: string,
  filter: CatalogFilter,
  recentIcons: readonly RecentIcon[],
): readonly PickerGroup[] {
  const limit = filter.kind === "all" ? GROUP_PREVIEW_LIMIT : null;
  const catalogGroups = searchIconIndex(index, text, filter, limit).map(
    (group): PickerGroup => ({
      id: group.catalogId,
      kind: "catalog",
      total: group.total,
      items: group.names.map((name) => ({
        catalogId: group.catalogId,
        name,
        variant: null,
      })),
    }),
  );
  if (normalizeQuery(text) !== null) return catalogGroups;
  const recent = recentItems(index, recentIcons, filter);
  if (recent.length === 0) return catalogGroups;
  return [
    {
      id: RECENT_GROUP_ID,
      kind: "recent",
      total: recent.length,
      items: recent,
    },
    ...catalogGroups,
  ];
}

export function useIconSearch(
  text: string,
  filter: CatalogFilter,
): IconSearchResult {
  const index = useIconIndex();
  const { recentIcons } = useRecentIcons();
  const debouncedText = useDebouncedValue(text, ICON_SEARCH_DEBOUNCE_MS);

  if (index.data !== undefined) {
    return {
      kind: "ready",
      query: normalizeQuery(debouncedText),
      groups: searchGroups(index.data, debouncedText, filter, recentIcons),
    };
  }
  if (index.isError) {
    return { kind: "error", retry: () => void index.refetch() };
  }
  return { kind: "loading" };
}
