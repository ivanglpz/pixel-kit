import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  filterAssets,
  mergeAssetPages,
  resolveAssetListStatus,
  useAssetUploads,
  useProjectAssets,
  useRecentUploadHighlight,
} from "@/features/assets";
import { useLoadRemainingPages } from "@/hooks/useLoadRemainingPages";
import type { AssetSummary } from "@/domain/assets";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toAssetImageRef } from "../../../bridge/insert-image";
import type { ImageRef } from "../../../core/types";
import {
  useAccountGate,
  type AccountGate,
} from "../../../hooks/useAccountGate";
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

type ImagePicker = Readonly<ReturnType<typeof useImagePicker>>;

interface ImagePickerPartProps {
  readonly picker: ImagePicker;
}

interface ImagePickerDialogProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onPick: (image: ImageRef) => void;
}

function useImagePickerAssets(
  isOpen: boolean,
  query: string,
  isGuest: boolean,
) {
  const projectId = useRouteProjectId();
  const canEdit = useCanEditProject(projectId);
  const projectAssets = useProjectAssets(
    isOpen ? projectId : null,
    PICKER_SORT,
  );
  const recentAssetIds = useRecentUploadHighlight(projectId);

  const loadedAssets = mergeAssetPages(projectAssets.data?.pages ?? []);
  const visibleAssets = filterAssets(loadedAssets, query);
  const listStatus = resolveAssetListStatus({
    isPending: projectAssets.isPending,
    isError: projectAssets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: projectAssets.hasNextPage,
  });
  const status = isGuest ? "empty" : listStatus;

  useLoadRemainingPages(projectAssets, query.trim() !== "");

  return {
    canEdit,
    canUpload: canEdit || isGuest,
    hasNextPage: projectAssets.hasNextPage,
    isFetchingNextPage: projectAssets.isFetchingNextPage,
    isNextPageError:
      projectAssets.isFetchNextPageError && !projectAssets.isFetchingNextPage,
    retryLoad: () => void projectAssets.refetch(),
    loadMore: () => void projectAssets.fetchNextPage(),
    recentAssetIds,
    loadedAssets,
    visibleAssets,
    status,
  };
}

function useImageUploads(gate: AccountGate) {
  const projectId = useRouteProjectId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploads, enqueue, retry, dismiss } = useAssetUploads(projectId);

  const handleUploadFiles = (files: readonly File[]) => {
    gate.runOrGate("upload", () => enqueue(files, null));
  };

  const handleOpenFilePicker = () => {
    if (gate.isGuest) {
      gate.requestAccount("upload");
      return;
    }
    fileInputRef.current?.click();
  };

  return {
    fileInputRef,
    uploads,
    retry,
    dismiss,
    handleUploadFiles,
    handleOpenFilePicker,
  };
}

function useImagePicker(props: ImagePickerDialogProps) {
  const gate = useAccountGate();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const assets = useImagePickerAssets(props.isOpen, query, gate.isGuest);
  const files = useImageUploads(gate);
  const { onClose, onPick } = props;
  const selectedAsset =
    assets.loadedAssets.find((asset) => asset._id === selectedId) ?? null;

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

  return {
    ...assets,
    ...files,
    query,
    setQuery,
    selectedId,
    setSelectedId,
    selectedAsset,
    handleOpenChange,
    handlePick,
  };
}

export function ImagePickerDialog(props: ImagePickerDialogProps) {
  const picker = useImagePicker(props);

  return (
    <Dialog open={props.isOpen} onOpenChange={picker.handleOpenChange}>
      <DialogContent className="flex h-[min(560px,calc(100dvh-2rem))] max-w-xl flex-col gap-3 sm:max-w-xl">
        <ImagePickerHeader />
        {picker.canEdit && (
          <AssetFileInput
            inputRef={picker.fileInputRef}
            onFiles={picker.handleUploadFiles}
          />
        )}
        <AssetsDropZone
          isEnabled={picker.canUpload}
          onFiles={picker.handleUploadFiles}
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"
        >
          <ImagePickerBody picker={picker} />
        </AssetsDropZone>
        <ImagePickerFooter picker={picker} />
      </DialogContent>
    </Dialog>
  );
}

function ImagePickerHeader() {
  const t = useTranslations("editor.imagePicker");
  const tUploads = useTranslations("assets.uploads");

  return (
    <DialogHeader>
      <DialogTitle className="text-base">{t("title")}</DialogTitle>
      <DialogDescription className="text-xs">
        {tUploads("limitsHint")}
      </DialogDescription>
    </DialogHeader>
  );
}

function ImagePickerBody({ picker }: ImagePickerPartProps) {
  const tAssets = useTranslations("editor.assets");
  const { status, query, setQuery, uploads, retry, dismiss } = picker;
  const showSearch = status !== "empty" && status !== "error";

  return (
    <>
      {showSearch && (
        <AssetSearch
          label={tAssets("search")}
          query={query}
          isDisabled={status === "loading"}
          onQueryChange={setQuery}
        />
      )}
      <UploadQueue uploads={uploads} onRetry={retry} onDismiss={dismiss} />
      <div className="min-h-0 flex-1 overflow-y-auto p-1">
        <ImagePickerList picker={picker} />
      </div>
    </>
  );
}

function ImagePickerList({ picker }: ImagePickerPartProps) {
  const { status, query, setQuery, canUpload } = picker;

  switch (status) {
    case "loading":
      return <AssetGridSkeleton columns="four" />;
    case "error":
      return <AssetsLoadError onRetry={picker.retryLoad} />;
    case "empty":
      return (
        <AssetsEmpty
          canUpload={canUpload}
          onUpload={picker.handleOpenFilePicker}
        />
      );
    case "searching":
      return (
        <AssetsSearching
          isError={picker.isNextPageError}
          onRetry={picker.loadMore}
        />
      );
    case "no-results":
      return <AssetsNoResults query={query} onClear={() => setQuery("")} />;
    case "data":
      return <ImagePickerData picker={picker} />;
  }
}

function ImagePickerData({ picker }: ImagePickerPartProps) {
  const { visibleAssets, recentAssetIds } = picker;

  const renderTile = (asset: AssetSummary) => (
    <AssetTile
      name={asset.name}
      thumbnailUrl={asset.thumbnailUrl}
      width={asset.width}
      height={asset.height}
      sizeBytes={asset.sizeBytes}
      label={asset.name}
      isPressed={asset._id === picker.selectedId}
      isHighlighted={recentAssetIds.includes(asset._id)}
      onActivate={() => picker.setSelectedId(asset._id)}
      onDoubleActivate={() => picker.handlePick(asset)}
      onDragStart={null}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      <AssetGrid
        assets={visibleAssets}
        columns="four"
        renderTile={renderTile}
      />
      {picker.hasNextPage && (
        <LoadMoreAssets
          isFetching={picker.isFetchingNextPage}
          isError={picker.isNextPageError}
          onLoadMore={picker.loadMore}
        />
      )}
    </div>
  );
}

function ImagePickerFooter({ picker }: ImagePickerPartProps) {
  return (
    <DialogFooter className="flex-row items-center sm:justify-between">
      {picker.canUpload ? (
        <ImagePickerUploadButton onClick={picker.handleOpenFilePicker} />
      ) : (
        <span />
      )}
      <ImagePickerActions picker={picker} />
    </DialogFooter>
  );
}

function ImagePickerUploadButton({
  onClick,
}: {
  readonly onClick: () => void;
}) {
  const tAssets = useTranslations("editor.assets");

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-xs"
      onClick={onClick}
    >
      <Upload aria-hidden="true" />
      {tAssets("upload")}
    </Button>
  );
}

function ImagePickerActions({ picker }: ImagePickerPartProps) {
  const t = useTranslations("editor.imagePicker");
  const { selectedAsset, handleOpenChange, handlePick } = picker;

  return (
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
        onClick={() => {
          if (selectedAsset !== null) handlePick(selectedAsset);
        }}
      >
        {t("useImage")}
      </Button>
    </div>
  );
}
