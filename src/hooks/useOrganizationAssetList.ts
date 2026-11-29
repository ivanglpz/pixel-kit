import {
  filterAssets,
  hasActiveAssetFilters,
  mergeAssetPages,
  resolveAssetTotals,
  resolveOrganizationAssetsStatus,
  type OrganizationAssetLookup,
} from "@/utils/assetList";
import type { AssetSummary } from "@/utils/assets";
import { useAssetListQuery } from "./useAssetListQuery";
import { useLoadRemainingPages } from "./useLoadRemainingPages";
import { useOrganizationAsset } from "./useOrganizationAsset";
import { useOrganizationAssetFacets } from "./useOrganizationAssetFacets";
import { useOrganizationAssets } from "./useOrganizationAssets";

function resolveDetailLookup(
  assetId: string | null,
  loadedAssets: readonly AssetSummary[],
  fetched: OrganizationAssetLookup,
): OrganizationAssetLookup | null {
  if (assetId === null) return null;
  const loaded = loadedAssets.find((asset) => asset._id === assetId);
  return loaded === undefined ? fetched : { kind: "found", asset: loaded };
}

export function useOrganizationAssetList(organizationId: string) {
  const listQuery = useAssetListQuery(organizationId);
  const assets = useOrganizationAssets(organizationId, listQuery.filters);
  const facets = useOrganizationAssetFacets(organizationId);
  const detail = useOrganizationAsset(organizationId, listQuery.assetId);

  const { filters, assetId } = listQuery;
  const pages = assets.data === undefined ? [] : assets.data.pages;
  const loadedAssets = mergeAssetPages(pages);
  const visibleAssets = filterAssets(loadedAssets, filters.q);
  const status = resolveOrganizationAssetsStatus({
    isPending: assets.isPending,
    isError: assets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: assets.hasNextPage,
    hasFilters: hasActiveAssetFilters(filters),
  });

  const loadMore = () => assets.fetchNextPage();
  const retry = () => assets.refetch();

  useLoadRemainingPages(assets, filters.q.trim() !== "");

  return {
    listQuery,
    facets: facets.data === undefined ? null : facets.data,
    visibleAssets,
    status,
    totals: resolveAssetTotals({ pages, visibleAssets, query: filters.q }),
    detailLookup: resolveDetailLookup(assetId, loadedAssets, detail.lookup),
    retryDetail: detail.retry,
    hasNextPage: assets.hasNextPage,
    isFetchingNextPage: assets.isFetchingNextPage,
    isFetchNextPageError: assets.isFetchNextPageError,
    loadMore,
    retry,
  };
}
