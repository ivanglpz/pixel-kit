import { assetUploadsStore } from "@/stores/assetUploads";
import { useEffect, useSyncExternalStore } from "react";

const RECENT_UPLOAD_HIGHLIGHT_MS = 1000;

const NO_RECENT_ASSETS: readonly string[] = [];

export function useRecentUploadHighlight(
  projectId: string | null,
): readonly string[] {
  const recentAssetIds = useSyncExternalStore(
    assetUploadsStore.subscribe,
    () =>
      projectId === null
        ? NO_RECENT_ASSETS
        : assetUploadsStore.getSnapshot(projectId).recentAssetIds,
    () => NO_RECENT_ASSETS,
  );

  useEffect(() => {
    if (projectId === null || recentAssetIds.length === 0) return;
    const timeoutId = setTimeout(
      () => assetUploadsStore.clearRecent(projectId, recentAssetIds),
      RECENT_UPLOAD_HIGHLIGHT_MS,
    );
    return () => clearTimeout(timeoutId);
  }, [projectId, recentAssetIds]);

  return recentAssetIds;
}
