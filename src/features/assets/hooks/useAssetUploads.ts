import { track } from "@/analytics/client";
import { useStore } from "@/hooks/useStore";
import {
  assetUploadsStore,
  type AssetUploadsSnapshot,
  type UploadHandlers,
} from "@/features/assets/stores/asset-uploads";
import { prependAssetToPages } from "@/features/assets/utils/asset-list";
import type { AssetListPage, AssetSummary } from "@/domain/assets";
import { ASSET_MAX_FILES_PER_BATCH } from "@/domain/assets";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { ASSET_FACETS_QUERY_KEY } from "./useOrganizationAssetFacets";
import { ASSETS_QUERY_KEY } from "./asset-pages-query";

const NO_UPLOADS: AssetUploadsSnapshot = assetUploadsStore.getServerSnapshot();

export function useAssetUploads(projectId: string | null) {
  const t = useTranslations("assets.uploads");
  const queryClient = useQueryClient();
  const uploads = useStore({
    subscribe: assetUploadsStore.subscribe,
    getSnapshot: () =>
      projectId === null
        ? NO_UPLOADS
        : assetUploadsStore.getSnapshot(projectId),
    getServerSnapshot: assetUploadsStore.getServerSnapshot,
  });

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
        track("asset_uploaded");
        showUploaded(projectId, asset);
        handlers?.onUploaded(asset, file);
      },
      onFailed: (failure, file) => {
        track("asset_upload_failed", { reason: failure });
        if (handlers === null) {
          toast.error(t(`failures.${failure}`), { description: file.name });
          return;
        }
        handlers.onFailed(failure, file);
      },
    });
    track("asset_upload_started", { count: files.length });
    if (validation.overflow > 0)
      toast.error(t("overflow", { max: ASSET_MAX_FILES_PER_BATCH }));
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
