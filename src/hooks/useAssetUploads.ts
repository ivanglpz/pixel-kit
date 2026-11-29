import { ASSET_FACETS_QUERY_KEY, ASSETS_QUERY_KEY } from "@/services/assets";
import {
  assetUploadsStore,
  type AssetUploadsSnapshot,
  type UploadHandlers,
} from "@/stores/assetUploads";
import { prependAssetToPages } from "@/utils/assetList";
import type { AssetListPage, AssetSummary } from "@/utils/assets";
import { UPLOAD_OVERFLOW_MESSAGE } from "@/utils/assetUploads";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";

const NO_UPLOADS: AssetUploadsSnapshot = assetUploadsStore.getServerSnapshot();

export function useAssetUploads(projectId: string | null) {
  const queryClient = useQueryClient();
  const uploads = useSyncExternalStore(
    assetUploadsStore.subscribe,
    () =>
      projectId === null
        ? NO_UPLOADS
        : assetUploadsStore.getSnapshot(projectId),
    assetUploadsStore.getServerSnapshot,
  );

  const showUploaded = (uploadProjectId: string, asset: AssetSummary) => {
    queryClient.setQueriesData<InfiniteData<AssetListPage, number>>(
      {
        queryKey: [
          ASSETS_QUERY_KEY,
          { kind: "project", projectId: uploadProjectId },
          { sort: "newest" },
        ],
      },
      (data) => (data === undefined ? data : prependAssetToPages(data, asset)),
    );
    void queryClient.invalidateQueries({ queryKey: [ASSETS_QUERY_KEY] });
    void queryClient.invalidateQueries({ queryKey: [ASSET_FACETS_QUERY_KEY] });
  };

  const enqueue = (
    files: readonly File[],
    handlers: UploadHandlers | null,
  ): boolean => {
    if (projectId === null || files.length === 0) return false;
    const validation = assetUploadsStore.enqueue(projectId, files, {
      onUploaded: (asset, file) => {
        showUploaded(projectId, asset);
        handlers?.onUploaded(asset, file);
      },
      onFailed: (failure, file) => handlers?.onFailed(failure, file),
    });
    if (validation.overflow > 0) toast.error(UPLOAD_OVERFLOW_MESSAGE);
    return true;
  };

  const retry = (uploadId: string) => {
    if (projectId !== null) assetUploadsStore.retry(projectId, uploadId);
  };

  const dismiss = (uploadId: string) => {
    if (projectId !== null) assetUploadsStore.dismiss(projectId, uploadId);
  };

  return { uploads, enqueue, retry, dismiss };
}
