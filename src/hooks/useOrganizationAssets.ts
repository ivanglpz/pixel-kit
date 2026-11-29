import {
  ASSETS_QUERY_KEY,
  ASSETS_STALE_TIME_MS,
  listAssets,
} from "@/services/assets";
import { toAssetServerFilters, type AssetListFilters } from "@/utils/assetList";
import { ASSET_PAGE_SIZE } from "@/utils/assets";
import { skipToken, useInfiniteQuery } from "@tanstack/react-query";

export function useOrganizationAssets(
  organizationId: string | null,
  filters: AssetListFilters,
) {
  const serverFilters = toAssetServerFilters(filters);
  return useInfiniteQuery({
    queryKey: [
      ASSETS_QUERY_KEY,
      { kind: "organization", organizationId },
      serverFilters,
    ],
    queryFn:
      organizationId === null
        ? skipToken
        : ({ pageParam, signal }) =>
            listAssets(
              {
                scope: {
                  kind: "organization",
                  organizationId,
                  projectId: serverFilters.projectId,
                },
                types: serverFilters.type === null ? [] : [serverFilters.type],
                uploadedBy: serverFilters.uploadedBy,
                usage: serverFilters.usage,
                sort: serverFilters.sort,
                offset: pageParam,
                limit: ASSET_PAGE_SIZE,
              },
              signal,
            ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    staleTime: ASSETS_STALE_TIME_MS,
  });
}
