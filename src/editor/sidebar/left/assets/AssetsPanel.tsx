import { DeleteAssetsDialog } from "@/components/assets/DeleteAssetsDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { useAssetUploads } from "@/hooks/useAssetUploads";
import { useLoadRemainingPages } from "@/hooks/useLoadRemainingPages";
import { useProjectAssets } from "@/hooks/useProjectAssets";
import { ASSET_SORTS } from "@/utils/assets";
import { useRecentUploadHighlight } from "@/hooks/useRecentUploadHighlight";
import {
  filterAssets,
  isAssetSort,
  mergeAssetPages,
  resolveAssetListStatus,
  sortAssets,
} from "@/utils/assetList";
import type { AssetSummary } from "@/utils/assets";
import { buildOrganizationAssetsHref } from "@/utils/organizationRoutes";
import { ArrowDownUp, Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { writeAssetDrag } from "../../../bridge/asset-drag-source";
import { toAssetImageRef } from "../../../bridge/insert-image";
import { useHasPendingPages } from "../../../bridge/useHasPendingPages";
import { useImageUsages } from "../../../bridge/useImageUsages";
import { useInsertImage } from "../../../bridge/useInsertImage";
import { useSelectedKinds } from "../../../bridge/useSelectedProps";
import { useAccountGate } from "../../../hooks/useAccountGate";
import { useCanEditProject } from "@/editor/hooks/project/useCanEditProject";
import { useLeftSidebarTab } from "../../../hooks/useLeftSidebarTab";
import { useProject } from "@/editor/hooks/project/useProject";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";
import { inspectorSectionsFor } from "../../../utils/inspector";
import { SidebarSectionHeader } from "../../primitives/SidebarSectionHeader";
import { AssetFileInput } from "./AssetFileInput";
import { AssetGrid, AssetGridSkeleton } from "./AssetGrid";
import {
  AssetsEmpty,
  AssetsLoadError,
  AssetsNoResults,
  AssetsSearching,
  LoadMoreAssets,
} from "./AssetListStates";
import { AssetSearch } from "./AssetSearch";
import { AssetsDropZone } from "./AssetsDropZone";
import { AssetTile } from "./AssetTile";
import { AssetTileMenu } from "./AssetTileMenu";
import { UploadQueue } from "./UploadQueue";
import { useTranslations } from "next-intl";

interface ProjectAssetDeleteDialogProps {
  readonly asset: AssetSummary | null;
  readonly projectId: string;
  readonly canWrite: boolean;
  readonly onClose: () => void;
}

function ProjectAssetDeleteDialog({
  asset,
  projectId,
  canWrite,
  onClose,
}: ProjectAssetDeleteDialogProps) {
  const imageUsages = useImageUsages();
  const { data: project } = useProject(projectId);
  const usage = asset === null ? undefined : imageUsages.get(asset.url);

  return (
    <DeleteAssetsDialog
      assets={asset === null ? [] : [asset]}
      liveUsage={
        asset === null
          ? null
          : {
              projectId,
              projectName:
                project === undefined
                  ? asset.project.name
                  : project.summary.name,
              layerCount: usage === undefined ? 0 : usage.layerCount,
            }
      }
      canWrite={canWrite}
      onClose={onClose}
      onDeleted={null}
    />
  );
}

export function AssetsPanel() {
  const tSorts = useTranslations("assets.toolbar.sorts");
  const t = useTranslations("editor.assets");
  const projectId = useRouteProjectId();
  const canEdit = useCanEditProject(projectId);
  const { data: project } = useProject(projectId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [assetToDelete, setAssetToDelete] = useState<AssetSummary | null>(null);

  const { assetSort, setAssetSort } = useLeftSidebarTab();
  const projectAssets = useProjectAssets(projectId, assetSort);
  const { uploads, enqueue, retry, dismiss } = useAssetUploads(projectId);
  const recentAssetIds = useRecentUploadHighlight(projectId);
  const { insertAtCenter, applyFill } = useInsertImage();
  const selectedKinds = useSelectedKinds();
  const hasPendingPages = useHasPendingPages();
  const { runOrGate } = useAccountGate();

  const pages = projectAssets.data?.pages ?? [];
  const loadedAssets = sortAssets(mergeAssetPages(pages), assetSort);
  const visibleAssets = filterAssets(loadedAssets, query);
  const total = pages.length === 0 ? null : pages[0].total;
  const status = resolveAssetListStatus({
    isPending: projectAssets.isPending,
    isError: projectAssets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: projectAssets.hasNextPage,
  });
  const canUseAsFill = inspectorSectionsFor(selectedKinds).fill === "image";
  const organizationId =
    project === undefined ? null : project.summary.organization;

  const handleSortChange = (value: string) => {
    if (isAssetSort(value)) setAssetSort(value);
  };

  const handleUploadFiles = (files: readonly File[]) => {
    runOrGate("upload", () => enqueue(files, null));
  };

  const handleOpenFilePicker = () => fileInputRef.current?.click();

  const handleClearQuery = () => setQuery("");

  const handleRetryLoad = () => void projectAssets.refetch();

  const handleLoadMore = () => void projectAssets.fetchNextPage();

  const handleDragStart = (
    event: DragEvent<HTMLButtonElement>,
    asset: AssetSummary,
  ) => writeAssetDrag(event.dataTransfer, toAssetImageRef(asset));

  const renderTile = (asset: AssetSummary) => {
    const tile = (
      <AssetTile
        name={asset.name}
        thumbnailUrl={asset.thumbnailUrl}
        width={asset.width}
        height={asset.height}
        sizeBytes={asset.sizeBytes}
        label={canEdit ? `Insert ${asset.name}` : asset.name}
        isPressed={null}
        isHighlighted={recentAssetIds.includes(asset._id)}
        onActivate={
          canEdit ? () => insertAtCenter(toAssetImageRef(asset)) : null
        }
        onDoubleActivate={null}
        onDragStart={canEdit ? (event) => handleDragStart(event, asset) : null}
      />
    );
    return (
      <AssetTileMenu
        name={asset.name}
        organizationAssetsHref={
          organizationId === null
            ? null
            : buildOrganizationAssetsHref(organizationId, null, asset._id)
        }
        onInsert={canEdit ? () => insertAtCenter(toAssetImageRef(asset)) : null}
        onUseAsFill={
          canEdit && canUseAsFill
            ? () => applyFill(toAssetImageRef(asset))
            : null
        }
        onDelete={
          canEdit && !hasPendingPages ? () => setAssetToDelete(asset) : null
        }
      >
        {tile}
      </AssetTileMenu>
    );
  };

  useLoadRemainingPages(projectAssets, query.trim() !== "");

  return (
    <AssetsDropZone
      isEnabled={canEdit}
      onFiles={handleUploadFiles}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <section
        aria-label={t("title")}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <SidebarSectionHeader
          title={
            total === null ? t("title") : t("titleCount", { count: total })
          }
          actions={
            <div className="flex items-center">
              {canEdit && (
                <IconButton
                  aria-label={t("upload")}
                  className="size-6"
                  onClick={handleOpenFilePicker}
                >
                  <Upload aria-hidden="true" />
                </IconButton>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton
                    aria-label={t("sortLabel", { sort: tSorts(assetSort) })}
                    className="size-6"
                    disabled={status === "loading"}
                  >
                    <ArrowDownUp aria-hidden="true" />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuRadioGroup
                    value={assetSort}
                    onValueChange={handleSortChange}
                  >
                    {ASSET_SORTS.map((sort) => (
                      <DropdownMenuRadioItem
                        key={sort}
                        value={sort}
                        className="text-xs"
                      >
                        {tSorts(sort)}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          }
        />
        {canEdit && (
          <AssetFileInput inputRef={fileInputRef} onFiles={handleUploadFiles} />
        )}
        {status !== "empty" && status !== "error" && (
          <div className="px-2 pb-2">
            <AssetSearch
              label={t("search")}
              query={query}
              isDisabled={status === "loading"}
              onQueryChange={setQuery}
            />
          </div>
        )}
        <UploadQueue uploads={uploads} onRetry={retry} onDismiss={dismiss} />
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {status === "loading" && <AssetGridSkeleton columns="two" />}
          {status === "error" && <AssetsLoadError onRetry={handleRetryLoad} />}
          {status === "empty" && (
            <AssetsEmpty canUpload={canEdit} onUpload={handleOpenFilePicker} />
          )}
          {status === "searching" && (
            <AssetsSearching
              isError={
                projectAssets.isFetchNextPageError &&
                !projectAssets.isFetchingNextPage
              }
              onRetry={handleLoadMore}
            />
          )}
          {status === "no-results" && (
            <AssetsNoResults query={query} onClear={handleClearQuery} />
          )}
          {status === "data" && (
            <div className="flex flex-col gap-2">
              <AssetGrid
                assets={visibleAssets}
                columns="two"
                renderTile={renderTile}
              />
              {projectAssets.hasNextPage && (
                <LoadMoreAssets
                  isFetching={projectAssets.isFetchingNextPage}
                  isError={
                    projectAssets.isFetchNextPageError &&
                    !projectAssets.isFetchingNextPage
                  }
                  onLoadMore={handleLoadMore}
                />
              )}
            </div>
          )}
        </div>
      </section>
      {projectId !== null && assetToDelete !== null && (
        <ProjectAssetDeleteDialog
          asset={assetToDelete}
          projectId={projectId}
          canWrite={canEdit}
          onClose={() => setAssetToDelete(null)}
        />
      )}
    </AssetsDropZone>
  );
}
