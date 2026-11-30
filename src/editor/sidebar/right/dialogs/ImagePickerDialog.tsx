import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAssetUploads } from "@/hooks/useAssetUploads";
import { useLoadRemainingPages } from "@/hooks/useLoadRemainingPages";
import { useProjectAssets } from "@/hooks/useProjectAssets";
import { useRecentUploadHighlight } from "@/hooks/useRecentUploadHighlight";
import {
  filterAssets,
  mergeAssetPages,
  resolveAssetListStatus,
} from "@/utils/assetList";
import type { AssetSummary } from "@/utils/assets";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toAssetImageRef } from "../../../bridge/insert-image";
import type { ImageRef } from "../../../core/types";
import { useAccountGate } from "../../../hooks/useAccountGate";
import { useCanEditProject } from "@/editor/hooks/project/useCanEditProject";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { AssetFileInput } from "../../left/assets/AssetFileInput";
import { AssetGrid, AssetGridSkeleton } from "../../left/assets/AssetGrid";
import {
  AssetsEmpty,
  AssetsLoadError,
  AssetsNoResults,
  AssetsSearching,
  LoadMoreAssets,
} from "../../left/assets/AssetListStates";
import { AssetSearch } from "../../left/assets/AssetSearch";
import { AssetsDropZone } from "../../left/assets/AssetsDropZone";
import { AssetTile } from "../../left/assets/AssetTile";
import { UploadQueue } from "../../left/assets/UploadQueue";
import { useTranslations } from "next-intl";

const PICKER_SORT = "newest";

interface ImagePickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onPick: (image: ImageRef) => void;
}

export function ImagePickerDialog({
  isOpen,
  onClose,
  onPick,
}: ImagePickerDialogProps) {
  const t = useTranslations("editor.imagePicker");
  const tAssets = useTranslations("editor.assets");
  const tUploads = useTranslations("assets.uploads");
  const projectId = useRouteProjectId();
  const canEdit = useCanEditProject(projectId);
  const { isGuest, runOrGate, requestAccount } = useAccountGate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const projectAssets = useProjectAssets(
    isOpen ? projectId : null,
    PICKER_SORT,
  );
  const { uploads, enqueue, retry, dismiss } = useAssetUploads(projectId);
  const recentAssetIds = useRecentUploadHighlight(projectId);

  const pages = projectAssets.data?.pages ?? [];
  const loadedAssets = mergeAssetPages(pages);
  const visibleAssets = filterAssets(loadedAssets, query);
  const selectedAsset =
    loadedAssets.find((asset) => asset._id === selectedId) ?? null;
  const canUpload = canEdit || isGuest;
  const listStatus = resolveAssetListStatus({
    isPending: projectAssets.isPending,
    isError: projectAssets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: projectAssets.hasNextPage,
  });
  const status = isGuest ? "empty" : listStatus;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) return;
    setSelectedId(null);
    setQuery("");
    onClose();
  };

  const handlePick = (asset: AssetSummary) => {
    onPick(toAssetImageRef(asset));
    handleOpenChange(false);
  };

  const handleUseImage = () => {
    if (selectedAsset !== null) handlePick(selectedAsset);
  };

  const handleUploadFiles = (files: readonly File[]) => {
    runOrGate("upload", () => enqueue(files, null));
  };

  const handleOpenFilePicker = () => {
    if (isGuest) {
      requestAccount("upload");
      return;
    }
    fileInputRef.current?.click();
  };

  const renderTile = (asset: AssetSummary) => (
    <AssetTile
      name={asset.name}
      thumbnailUrl={asset.thumbnailUrl}
      width={asset.width}
      height={asset.height}
      sizeBytes={asset.sizeBytes}
      label={asset.name}
      isPressed={asset._id === selectedId}
      isHighlighted={recentAssetIds.includes(asset._id)}
      onActivate={() => setSelectedId(asset._id)}
      onDoubleActivate={() => handlePick(asset)}
      onDragStart={null}
    />
  );

  useLoadRemainingPages(projectAssets, query.trim() !== "");

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="flex h-[min(560px,calc(100dvh-2rem))] max-w-xl flex-col gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base">{t("title")}</DialogTitle>
          <DialogDescription className="text-xs">
            {tUploads("limitsHint")}
          </DialogDescription>
        </DialogHeader>
        {canEdit && (
          <AssetFileInput inputRef={fileInputRef} onFiles={handleUploadFiles} />
        )}
        <AssetsDropZone
          isEnabled={canUpload}
          onFiles={handleUploadFiles}
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"
        >
          {status !== "empty" && status !== "error" && (
            <AssetSearch
              label={tAssets("search")}
              query={query}
              isDisabled={status === "loading"}
              onQueryChange={setQuery}
            />
          )}
          <UploadQueue uploads={uploads} onRetry={retry} onDismiss={dismiss} />
          <div className="min-h-0 flex-1 overflow-y-auto p-1">
            {status === "loading" && <AssetGridSkeleton columns="four" />}
            {status === "error" && (
              <AssetsLoadError onRetry={() => void projectAssets.refetch()} />
            )}
            {status === "empty" && (
              <AssetsEmpty
                canUpload={canUpload}
                onUpload={handleOpenFilePicker}
              />
            )}
            {status === "searching" && (
              <AssetsSearching
                isError={
                  projectAssets.isFetchNextPageError &&
                  !projectAssets.isFetchingNextPage
                }
                onRetry={() => void projectAssets.fetchNextPage()}
              />
            )}
            {status === "no-results" && (
              <AssetsNoResults query={query} onClear={() => setQuery("")} />
            )}
            {status === "data" && (
              <div className="flex flex-col gap-2">
                <AssetGrid
                  assets={visibleAssets}
                  columns="four"
                  renderTile={renderTile}
                />
                {projectAssets.hasNextPage && (
                  <LoadMoreAssets
                    isFetching={projectAssets.isFetchingNextPage}
                    isError={
                      projectAssets.isFetchNextPageError &&
                      !projectAssets.isFetchingNextPage
                    }
                    onLoadMore={() => void projectAssets.fetchNextPage()}
                  />
                )}
              </div>
            )}
          </div>
        </AssetsDropZone>
        <DialogFooter className="flex-row items-center sm:justify-between">
          {canUpload ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={handleOpenFilePicker}
            >
              <Upload aria-hidden="true" />
              {tAssets("upload")}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => handleOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={selectedAsset === null}
              className="bg-brand text-xs text-on-brand hover:bg-brand/90"
              onClick={handleUseImage}
            >
              {t("useImage")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
