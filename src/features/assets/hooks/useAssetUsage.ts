import { getAssetUsage } from "@/features/assets/services/assets";
import {
  toAssetIdBatches,
  uniqueIds,
} from "@/features/assets/utils/asset-list";
import type { AssetUsage } from "@/domain/assets";
import { skipToken, useQuery } from "@tanstack/react-query";

export const ASSET_USAGE_QUERY_KEY = "asset_usage";

const ASSET_USAGE_STALE_TIME_MS = 0;

async function fetchAssetUsage(
  assetIds: readonly string[],
  signal: AbortSignal,
): Promise<readonly AssetUsage[]> {
  const batches = await Promise.all(
    toAssetIdBatches(assetIds).map((batch) => getAssetUsage(batch, signal)),
  );
  return batches.flat();
}

export function useAssetUsage(assetIds: readonly string[]) {
  const sortedIds = uniqueIds(assetIds).toSorted();
  return useQuery({
    queryKey: [ASSET_USAGE_QUERY_KEY, ...sortedIds],
    queryFn:
      sortedIds.length === 0
        ? skipToken
        : ({ signal }) => fetchAssetUsage(sortedIds, signal),
    staleTime: ASSET_USAGE_STALE_TIME_MS,
  });
}
