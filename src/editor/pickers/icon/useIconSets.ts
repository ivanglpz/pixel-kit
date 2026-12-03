import { useQueries } from "@tanstack/react-query";
import {
  ICON_CHUNK_RETRY_COUNT,
  ICON_SET_GC_TIME_MS,
  NEVER_STALE_TIME,
} from "@/editor/constants/cache";
import { findCatalog } from "@/editor/icon-catalogs/catalog-lookup";
import {
  loadIconSet,
  type LoadedIconSet,
} from "@/editor/icon-catalogs/registry";
import type { IconCatalog } from "@/editor/icon-catalogs/types";

export const ICON_SET_QUERY_KEY = "icon_set";

export type IconSetState =
  | { readonly kind: "loading" }
  | { readonly kind: "error"; readonly retry: () => void }
  | { readonly kind: "ready"; readonly set: LoadedIconSet };

function findUniqueCatalogs(
  catalogIds: readonly string[],
): readonly IconCatalog[] {
  const uniqueIds = catalogIds.filter(
    (catalogId, index) => catalogIds.indexOf(catalogId) === index,
  );
  return uniqueIds.flatMap((catalogId) => {
    const catalog = findCatalog(catalogId);
    return catalog === null ? [] : [catalog];
  });
}

export function useIconSets(
  catalogIds: readonly string[],
): ReadonlyMap<string, IconSetState> {
  const queries = useQueries({
    queries: findUniqueCatalogs(catalogIds).map((catalog: IconCatalog) => ({
      queryKey: [ICON_SET_QUERY_KEY, catalog.id],
      queryFn: () => loadIconSet(catalog),
      staleTime: NEVER_STALE_TIME,
      gcTime: ICON_SET_GC_TIME_MS,
      retry: ICON_CHUNK_RETRY_COUNT,
      structuralSharing: false,
    })),
  });

  const catalogs = findUniqueCatalogs(catalogIds);

  return new Map(
    catalogs.map((catalog, index): [string, IconSetState] => {
      const query = queries[index];
      if (query === undefined) return [catalog.id, { kind: "loading" }];
      if (query.data !== undefined) {
        return [catalog.id, { kind: "ready", set: query.data }];
      }
      if (query.isError) {
        return [
          catalog.id,
          { kind: "error", retry: () => void query.refetch() },
        ];
      }
      return [catalog.id, { kind: "loading" }];
    }),
  );
}
