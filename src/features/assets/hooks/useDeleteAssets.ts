import { deleteAssets } from "@/features/assets/services/assets";
import {
  removeAssetsFromPages,
  toAssetIdBatches,
} from "@/features/assets/utils/asset-list";
import type { AssetListPage } from "@/domain/assets";
import {
  hasDeletionFailure,
  summarizeAssetDeletion,
  toAssetDeletionBatches,
  type AssetDeletionBatch,
} from "@/features/assets/utils/asset-usage-view";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { ORGANIZATIONS_QUERY_KEY } from "@/features/organizations";
import { ASSET_USAGE_QUERY_KEY } from "./useAssetUsage";
import { ASSET_FACETS_QUERY_KEY } from "./useOrganizationAssetFacets";
import { ASSET_QUERY_KEY } from "./useOrganizationAsset";
import { ASSETS_QUERY_KEY } from "./asset-pages-query";

async function deleteAssetsInBatches(
  assetIds: readonly string[],
): Promise<readonly AssetDeletionBatch[]> {
  const idBatches = toAssetIdBatches(assetIds);
  const settled = await Promise.allSettled(
    idBatches.map((batch) => deleteAssets(batch)),
  );
  const batches = toAssetDeletionBatches(idBatches, settled);
  if (batches.length > 0 && batches.every(({ kind }) => kind === "rejected")) {
    throw new Error("Every asset deletion batch failed", {
      cause: settled.find((outcome) => outcome.status === "rejected"),
    });
  }
  return batches;
}

export function useDeleteAssets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAssetsInBatches,
    onSuccess: (batches) => {
      const summary = summarizeAssetDeletion(batches);
      queryClient.setQueriesData<InfiniteData<AssetListPage, number>>(
        { queryKey: [ASSETS_QUERY_KEY] },
        (data) =>
          data === undefined
            ? data
            : removeAssetsFromPages(data, summary.deletedIds),
      );
      if (!hasDeletionFailure(summary, "forbidden")) return null;
      return queryClient.invalidateQueries({
        queryKey: [ORGANIZATIONS_QUERY_KEY],
      });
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
