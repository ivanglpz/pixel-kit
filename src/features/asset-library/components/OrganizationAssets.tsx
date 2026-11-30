import { Button } from "@/components/ui/button";
import { useAssetSelection } from "@/features/asset-library/hooks/useAssetSelection";
import { useLoadMoreWhenVisible } from "@/hooks/useLoadMoreWhenVisible";
import { useOrganizationAssetList } from "@/features/asset-library/hooks/useOrganizationAssetList";
import { useUser } from "@/features/account";
import { useWindowKeyDown } from "@/hooks/useWindowKeyDown";
import type { OrganizationSummary } from "@/utils/organizations";
import { clearAssetFilters } from "@/features/assets";
import type { AssetDeletionSummary } from "@/features/assets";
import { formatBytes } from "@/utils/format-bytes";
import {
  canWriteAssets,
  type AssetSort,
  type AssetSummary,
} from "@/utils/assets";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { ASSET_GRID_CLASS, AssetCard } from "./AssetCard";
import { AssetCardSkeletons } from "./AssetCardSkeletons";
import { AssetDetailDialog } from "./AssetDetailDialog";
import { AssetListHeader } from "./AssetListHeader";
import { AssetRow } from "./AssetRow";
import { AssetsSelectionBar } from "./AssetsSelectionBar";
import { AssetsStates } from "./AssetsStates";
import { AssetsToolbar } from "./AssetsToolbar";
import { DeleteAssetsDialog } from "@/features/assets";
import { useTranslations } from "next-intl";

interface OrganizationAssetsProps {
  readonly organization: OrganizationSummary;
}

const NEXT_PAGE_SKELETONS = 6;

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

function isDialogOpen(): boolean {
  return (
    document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
  );
}

function resolveLoadMoreState(
  isFetching: boolean,
  isError: boolean,
): "loading" | "retry" | "more" {
  if (isFetching) return "loading";
  return isError ? "retry" : "more";
}

export function OrganizationAssets({ organization }: OrganizationAssetsProps) {
  const t = useTranslations("assets");
  const searchRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const [assetsToDelete, setAssetsToDelete] = useState<readonly AssetSummary[]>(
    [],
  );
  const [now] = useState(() => new Date());

  const user = useUser();
  const assetList = useOrganizationAssetList(organization._id);
  const selection = useAssetSelection(
    assetList.visibleAssets.map((asset) => asset._id),
  );

  const { listQuery, visibleAssets, status } = assetList;
  const { filters } = listQuery;
  const visibleIds = visibleAssets.map((asset) => asset._id);

  const canWrite = canWriteAssets(organization.role);
  const currentUserId = user.data === undefined ? null : user.data.userId;
  const isSelectionMode = canWrite && selection.selectedIds.length > 0;
  const selectedAssets = visibleAssets.filter((asset) =>
    selection.selectedIds.includes(asset._id),
  );
  const canAutoLoad =
    status === "data" &&
    assetList.hasNextPage &&
    !assetList.isFetchingNextPage &&
    !assetList.isFetchNextPageError;

  const handleClearFilters = () =>
    listQuery.setFilters(clearAssetFilters(filters));
  const handleClearSearch = () => listQuery.setQuery("");
  const handleSortChange = (sort: AssetSort) =>
    listQuery.setFilters({ ...filters, sort });
  const handleDeleteSelected = () => setAssetsToDelete(selectedAssets);
  const handleDeleteAsset = (asset: AssetSummary) => setAssetsToDelete([asset]);
  const handleDeleteById = (assetId: string) =>
    setAssetsToDelete(visibleAssets.filter((asset) => asset._id === assetId));
  const handleCloseDelete = () => setAssetsToDelete([]);

  const handleDeleted = (summary: AssetDeletionSummary) => {
    selection.replace(
      selection.selectedIds.filter((id) => !summary.deletedIds.includes(id)),
    );
    if (
      listQuery.assetId === null ||
      !summary.deletedIds.includes(listQuery.assetId)
    ) {
      return null;
    }
    return listQuery.closeAsset();
  };

  const handleShortcut = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      isDialogOpen()
    ) {
      return;
    }
    if (event.key === "Escape" && isSelectionMode) {
      event.preventDefault();
      selection.clear();
      return;
    }
    if (event.key !== "/" || isTypingTarget(event.target)) return;
    if (searchRef.current === null) return;
    event.preventDefault();
    searchRef.current.focus();
  };

  useLoadMoreWhenVisible(loadMoreRef, canAutoLoad, assetList.loadMore);
  useWindowKeyDown(handleShortcut);

  return (
    <>
      <div className="min-h-0 overflow-y-auto bg-bg">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
          <div className="sticky top-0 z-10 flex flex-col gap-3 bg-bg pt-6 pb-2">
            <div className="flex flex-col items-start gap-1">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-ml-2 gap-1 text-xs text-subtle"
              >
                <Link href={buildOrganizationHref(organization._id)}>
                  <ChevronLeft aria-hidden="true" className="size-3.5" />
                  {t("projects")}
                </Link>
              </Button>
              <span
                className="max-w-full truncate text-xs text-subtle"
                title={organization.name}
              >
                {organization.name}
              </span>
              <h1 className="text-base font-semibold">{t("title")}</h1>
              {assetList.totals !== null && (
                <span className="text-2xs text-faint tabular-nums">
                  {t("totals", {
                    count: assetList.totals.count,
                    size: formatBytes(assetList.totals.bytes),
                  })}
                </span>
              )}
            </div>
            {isSelectionMode ? (
              <AssetsSelectionBar
                selectedCount={selection.selectedIds.length}
                loadedCount={visibleIds.length}
                onSelectAll={selection.selectAll}
                onClear={selection.clear}
                onDelete={handleDeleteSelected}
              />
            ) : (
              <AssetsToolbar
                filters={filters}
                facets={assetList.facets}
                currentUserId={currentUserId}
                isDisabled={status === "loading"}
                searchRef={searchRef}
                onQueryChange={listQuery.setQuery}
                onFiltersChange={listQuery.setFilters}
              />
            )}
          </div>
          <AssetsStates
            status={status}
            view={filters.view}
            organizationId={organization._id}
            organizationName={organization.name}
            query={filters.q}
            isSearchError={assetList.isFetchNextPageError}
            onRetry={assetList.retry}
            onRetrySearch={assetList.loadMore}
            onClearFilters={handleClearFilters}
            onClearSearch={handleClearSearch}
          />
          {status === "data" && filters.view === "grid" && (
            <div className={ASSET_GRID_CLASS}>
              {visibleAssets.map((asset) => (
                <AssetCard
                  key={asset._id}
                  asset={asset}
                  isSelected={selection.selectedIds.includes(asset._id)}
                  isSelectionMode={isSelectionMode}
                  canSelect={canWrite}
                  onOpen={listQuery.openAsset}
                  onToggle={selection.toggle}
                  onSelectRange={selection.selectRange}
                />
              ))}
              {assetList.isFetchingNextPage && (
                <AssetCardSkeletons count={NEXT_PAGE_SKELETONS} />
              )}
            </div>
          )}
          {status === "data" && filters.view === "list" && (
            <div role="table" aria-label={t("title")} className="flex flex-col">
              <AssetListHeader
                sort={filters.sort}
                onSortChange={handleSortChange}
              />
              {visibleAssets.map((asset) => (
                <AssetRow
                  key={asset._id}
                  asset={asset}
                  downloadHref={asset.url}
                  now={now}
                  isSelected={selection.selectedIds.includes(asset._id)}
                  isSelectionMode={isSelectionMode}
                  canSelect={canWrite}
                  onOpen={listQuery.openAsset}
                  onToggle={selection.toggle}
                  onSelectRange={selection.selectRange}
                  onDelete={canWrite ? handleDeleteById : null}
                />
              ))}
            </div>
          )}
          {status === "data" && assetList.hasNextPage && (
            <div ref={loadMoreRef}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={assetList.isFetchingNextPage}
                onClick={assetList.loadMore}
                className="w-full text-xs"
              >
                {t(
                  `loadMore.${resolveLoadMoreState(
                    assetList.isFetchingNextPage,
                    assetList.isFetchNextPageError,
                  )}`,
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
      <AssetDetailDialog
        lookup={assetList.detailLookup}
        currentUserId={currentUserId}
        canWrite={canWrite}
        now={now}
        onClose={listQuery.closeAsset}
        onRetry={assetList.retryDetail}
        onDelete={handleDeleteAsset}
      />
      <DeleteAssetsDialog
        assets={assetsToDelete}
        liveUsage={null}
        canWrite={canWrite}
        onClose={handleCloseDelete}
        onDeleted={handleDeleted}
      />
    </>
  );
}
