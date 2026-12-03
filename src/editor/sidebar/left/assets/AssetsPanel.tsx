import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import {
  DeleteAssetsDialog,
  filterAssets,
  isAssetSort,
  mergeAssetPages,
  resolveAssetListStatus,
  sortAssets,
  useAssetUploads,
  useProjectAssets,
  useRecentUploadHighlight,
  buildOrganizationAssetsHref,
  type AssetListStatus,
} from "@/features/assets";
import { useLoadRemainingPages } from "@/hooks/useLoadRemainingPages";
import { ASSET_SORTS } from "@/domain/assets";
import type { AssetSort, AssetSummary } from "@/domain/assets";
import { ArrowDownUp, Upload } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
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

interface AssetsSectionProps {
  readonly projectId: string | null;
  readonly canEdit: boolean;
  readonly upload: AssetFileUpload;
  readonly fileInputRef: RefObject<HTMLInputElement | null>;
  readonly onRequestDelete: (asset: AssetSummary) => void;
}

interface AssetsListAreaProps extends AssetsSectionProps {
  readonly list: AssetList;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly onUpload: () => void;
}

interface ProjectAssetTileProps {
  readonly asset: AssetSummary;
  readonly context: AssetTileContext;
  readonly onRequestDelete: (asset: AssetSummary) => void;
}

type AssetFileUpload = Readonly<ReturnType<typeof useAssetFileUpload>>;
type AssetList = Readonly<ReturnType<typeof useAssetList>>;
type AssetTileContext = Readonly<ReturnType<typeof useAssetTileContext>>;

function isSearchVisible(status: AssetListStatus) {
  return status !== "empty" && status !== "error";
}

function useAssetFileUpload(projectId: string | null) {
  const { uploads, enqueue, retry, dismiss } = useAssetUploads(projectId);
  const { runOrGate } = useAccountGate();

  const handleFiles = (files: readonly File[]) => {
    runOrGate("upload", () => enqueue(files, null));
  };

  return { uploads, retry, dismiss, handleFiles };
}

function useAssetList(
  projectId: string | null,
  assetSort: AssetSort,
  query: string,
) {
  const projectAssets = useProjectAssets(projectId, assetSort);
  const pages = projectAssets.data?.pages ?? [];
  const loadedAssets = sortAssets(mergeAssetPages(pages), assetSort);
  const visibleAssets = filterAssets(loadedAssets, query);
  const status = resolveAssetListStatus({
    isPending: projectAssets.isPending,
    isError: projectAssets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: projectAssets.hasNextPage,
  });

  const retryLoad = () => void projectAssets.refetch();

  const loadMore = () => void projectAssets.fetchNextPage();

  useLoadRemainingPages(projectAssets, query.trim() !== "");

  return {
    status,
    visibleAssets,
    total: pages[0]?.total ?? null,
    hasNextPage: projectAssets.hasNextPage,
    isFetchingNextPage: projectAssets.isFetchingNextPage,
    isNextPageError:
      projectAssets.isFetchNextPageError && !projectAssets.isFetchingNextPage,
    retryLoad,
    loadMore,
  };
}

function useAssetTileContext(projectId: string | null, canEdit: boolean) {
  const { data: project } = useProject(projectId);
  const recentAssetIds = useRecentUploadHighlight(projectId);
  const { insertAtCenter, applyFill } = useInsertImage();
  const selectedKinds = useSelectedKinds();
  const hasPendingPages = useHasPendingPages();

  return {
    canEdit,
    recentAssetIds,
    insertAtCenter,
    applyFill,
    hasPendingPages,
    canUseAsFill: inspectorSectionsFor(selectedKinds).fill === "image",
    organizationId: project === undefined ? null : project.summary.organization,
  };
}

function assetMenuActions(props: ProjectAssetTileProps) {
  const { asset, context, onRequestDelete } = props;
  const { canEdit, organizationId } = context;

  return {
    organizationAssetsHref:
      organizationId === null
        ? null
        : buildOrganizationAssetsHref(organizationId, null, asset._id),
    onInsert: canEdit
      ? () => context.insertAtCenter(toAssetImageRef(asset))
      : null,
    onUseAsFill:
      canEdit && context.canUseAsFill
        ? () => context.applyFill(toAssetImageRef(asset))
        : null,
    onDelete:
      canEdit && !context.hasPendingPages ? () => onRequestDelete(asset) : null,
  };
}

export function AssetsPanel() {
  const projectId = useRouteProjectId();
  const canEdit = useCanEditProject(projectId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [assetToDelete, setAssetToDelete] = useState<AssetSummary | null>(null);
  const upload = useAssetFileUpload(projectId);

  return (
    <AssetsDropZone
      isEnabled={canEdit}
      onFiles={upload.handleFiles}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <AssetsSection
        projectId={projectId}
        canEdit={canEdit}
        upload={upload}
        fileInputRef={fileInputRef}
        onRequestDelete={setAssetToDelete}
      />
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

function AssetsSection(props: AssetsSectionProps) {
  const t = useTranslations("editor.assets");
  const [query, setQuery] = useState("");
  const { assetSort } = useLeftSidebarTab();
  const list = useAssetList(props.projectId, assetSort, query);
  const { canEdit, upload, fileInputRef } = props;

  const handleOpenFilePicker = () => fileInputRef.current?.click();

  return (
    <section
      aria-label={t("title")}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <AssetsHeader
        canEdit={canEdit}
        isLoading={list.status === "loading"}
        total={list.total}
        onUpload={handleOpenFilePicker}
      />
      {canEdit && (
        <AssetFileInput inputRef={fileInputRef} onFiles={upload.handleFiles} />
      )}
      <AssetsListArea
        {...props}
        list={list}
        query={query}
        onQueryChange={setQuery}
        onUpload={handleOpenFilePicker}
      />
    </section>
  );
}

function AssetsHeader({
  canEdit,
  isLoading,
  total,
  onUpload,
}: {
  readonly canEdit: boolean;
  readonly isLoading: boolean;
  readonly total: number | null;
  readonly onUpload: () => void;
}) {
  const t = useTranslations("editor.assets");

  return (
    <SidebarSectionHeader
      title={total === null ? t("title") : t("titleCount", { count: total })}
      actions={
        <div className="flex items-center">
          {canEdit && (
            <IconButton
              aria-label={t("upload")}
              className="size-6"
              onClick={onUpload}
            >
              <Upload aria-hidden="true" />
            </IconButton>
          )}
          <AssetSortMenu isDisabled={isLoading} />
        </div>
      }
    />
  );
}

function AssetSortMenu({ isDisabled }: { readonly isDisabled: boolean }) {
  const tSorts = useTranslations("assets.toolbar.sorts");
  const t = useTranslations("editor.assets");
  const { assetSort, setAssetSort } = useLeftSidebarTab();

  const handleSortChange = (value: string) => {
    if (isAssetSort(value)) setAssetSort(value);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          aria-label={t("sortLabel", { sort: tSorts(assetSort) })}
          className="size-6"
          disabled={isDisabled}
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
            <DropdownMenuRadioItem key={sort} value={sort} className="text-xs">
              {tSorts(sort)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AssetsListArea(props: AssetsListAreaProps) {
  const t = useTranslations("editor.assets");
  const { list, query, upload, onQueryChange } = props;

  return (
    <>
      {isSearchVisible(list.status) && (
        <div className="px-2 pb-2">
          <AssetSearch
            label={t("search")}
            query={query}
            isDisabled={list.status === "loading"}
            onQueryChange={onQueryChange}
          />
        </div>
      )}
      <UploadQueue
        uploads={upload.uploads}
        onRetry={upload.retry}
        onDismiss={upload.dismiss}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <AssetsStatusView {...props} />
      </div>
    </>
  );
}

function AssetsStatusView(props: AssetsListAreaProps) {
  const { list, query, canEdit, onQueryChange, onUpload } = props;

  switch (list.status) {
    case "loading":
      return <AssetGridSkeleton columns="two" />;
    case "error":
      return <AssetsLoadError onRetry={list.retryLoad} />;
    case "empty":
      return <AssetsEmpty canUpload={canEdit} onUpload={onUpload} />;
    case "searching":
      return (
        <AssetsSearching
          isError={list.isNextPageError}
          onRetry={list.loadMore}
        />
      );
    case "no-results":
      return (
        <AssetsNoResults query={query} onClear={() => onQueryChange("")} />
      );
    case "data":
      return <AssetsDataView {...props} />;
  }
}

function AssetsDataView(props: AssetsListAreaProps) {
  const context = useAssetTileContext(props.projectId, props.canEdit);
  const { list, onRequestDelete } = props;

  return (
    <div className="flex flex-col gap-2">
      <AssetGrid
        assets={list.visibleAssets}
        columns="two"
        renderTile={(asset) => (
          <ProjectAssetTile
            asset={asset}
            context={context}
            onRequestDelete={onRequestDelete}
          />
        )}
      />
      {list.hasNextPage && (
        <LoadMoreAssets
          isFetching={list.isFetchingNextPage}
          isError={list.isNextPageError}
          onLoadMore={list.loadMore}
        />
      )}
    </div>
  );
}

function ProjectAssetTile(props: ProjectAssetTileProps) {
  const { asset, context } = props;
  const { canEdit } = context;
  const actions = assetMenuActions(props);

  return (
    <AssetTileMenu name={asset.name} {...actions}>
      <AssetTile
        name={asset.name}
        thumbnailUrl={asset.thumbnailUrl}
        width={asset.width}
        height={asset.height}
        sizeBytes={asset.sizeBytes}
        label={canEdit ? `Insert ${asset.name}` : asset.name}
        isPressed={null}
        isHighlighted={context.recentAssetIds.includes(asset._id)}
        onActivate={actions.onInsert}
        onDoubleActivate={null}
        onDragStart={
          canEdit
            ? (event) =>
                writeAssetDrag(event.dataTransfer, toAssetImageRef(asset))
            : null
        }
      />
    </AssetTileMenu>
  );
}
