import {
  ASSET_FACETS_QUERY_KEY,
  ASSET_QUERY_KEY,
  ASSET_USAGE_QUERY_KEY,
  ASSETS_QUERY_KEY,
  deleteAssets,
} from "@/services/assets";
import { removeAssetsFromPages, toAssetIdBatches } from "@/utils/assetList";
import type { AssetDeletionResult, AssetListPage } from "@/utils/assets";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";

async function deleteAssetsInBatches(
  assetIds: readonly string[],
): Promise<readonly AssetDeletionResult[]> {
  const batches = await Promise.all(
    toAssetIdBatches(assetIds).map((batch) => deleteAssets(batch)),
  );
  return batches.flat();
}

export function useDeleteAssets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAssetsInBatches,
    onSuccess: (results) => {
      const deletedIds = results
        .filter((result) => result.kind !== "forbidden")
        .map((result) => result.assetId);
      queryClient.setQueriesData<InfiniteData<AssetListPage, number>>(
        { queryKey: [ASSETS_QUERY_KEY] },
        (data) =>
          data === undefined ? data : removeAssetsFromPages(data, deletedIds),
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ASSET_FACETS_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ASSET_USAGE_QUERY_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ASSET_QUERY_KEY] }),
      ]),
  });
}
