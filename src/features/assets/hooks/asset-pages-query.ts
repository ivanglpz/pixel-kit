import {
  ASSETS_STALE_TIME_MS,
  listAssets,
  type AssetListParams,
} from "@/features/assets/services/assets";
import type { AssetServerFilters } from "@/features/assets/utils/asset-list";
import { ASSET_PAGE_SIZE, type AssetSort } from "@/domain/assets";
import { infiniteQueryOptions, skipToken } from "@tanstack/react-query";

export const ASSETS_QUERY_KEY = "assets";

type AssetPageRequest = Omit<AssetListParams, "offset" | "limit">;

type AssetPagesKey =
  | readonly [
      {
        readonly kind: "organization";
        readonly organizationId: string | null;
      },
      AssetServerFilters,
    ]
  | readonly [
      { readonly kind: "project"; readonly projectId: string | null },
      { readonly sort: AssetSort },
    ];

export function assetPagesQueryOptions(
  key: AssetPagesKey,
  request: AssetPageRequest | null,
) {
  return infiniteQueryOptions({
    queryKey: [ASSETS_QUERY_KEY, ...key],
    queryFn:
      request === null
        ? skipToken
        : ({ pageParam, signal }) =>
            listAssets(
              { ...request, offset: pageParam, limit: ASSET_PAGE_SIZE },
              signal,
            ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    staleTime: ASSETS_STALE_TIME_MS,
  });
}
