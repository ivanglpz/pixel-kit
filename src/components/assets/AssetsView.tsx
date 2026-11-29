import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAssetListQuery } from "@/hooks/useAssetListQuery";
import { useAssetSelection } from "@/hooks/useAssetSelection";
import { useLoadMoreWhenVisible } from "@/hooks/useLoadMoreWhenVisible";
import { useLoadRemainingPages } from "@/hooks/useLoadRemainingPages";
import { useOrganizationAsset } from "@/hooks/useOrganizationAsset";
import { useOrganizationAssetFacets } from "@/hooks/useOrganizationAssetFacets";
import { useOrganizationAssets } from "@/hooks/useOrganizationAssets";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useUser } from "@/hooks/useUser";
import { useWindowKeyDown } from "@/hooks/useWindowKeyDown";
import {
  clearAssetFilters,
  filterAssets,
  formatAssetTotals,
  hasActiveAssetFilters,
  mergeAssetPages,
  resolveAssetTotals,
  resolveOrganizationAssetsStatus,
  type OrganizationAssetLookup,
} from "@/utils/assetList";
import {
  canWriteAssets,
  type AssetSort,
  type AssetSummary,
} from "@/utils/assets";
import type { AssetDeletionSummary } from "@/utils/assetUsageView";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { findOrganization } from "@/utils/projectList";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { DeleteAssetsDialog } from "./DeleteAssetsDialog";
import { ASSET_GRID_CLASS, AssetCard } from "./AssetCard";
import { AssetDetailDialog } from "./AssetDetailDialog";
import { AssetListHeader, AssetRow } from "./AssetRow";
import { AssetsSelectionBar } from "./AssetsSelectionBar";
import { AssetCardSkeletons, AssetsStates } from "./AssetsStates";
import { AssetsToolbar } from "./AssetsToolbar";

interface AssetsViewProps {
  readonly organizationId: string | null;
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

function resolveDetailLookup(
  assetId: string | null,
  loadedAssets: readonly AssetSummary[],
  fetched: OrganizationAssetLookup,
): OrganizationAssetLookup | null {
  if (assetId === null) return null;
  const loaded = loadedAssets.find((asset) => asset._id === assetId);
  return loaded === undefined ? fetched : { kind: "found", asset: loaded };
}

function resolveLoadMoreLabel(isFetching: boolean, isError: boolean): string {
  if (isFetching) return "Loading...";
  return isError ? "Try again" : "Load more";
}

export function AssetsView({ organizationId }: AssetsViewProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const organizations = useOrganizations();
  const user = useUser();

  const [assetsToDelete, setAssetsToDelete] = useState<readonly AssetSummary[]>(
    [],
  );
  const [now] = useState(() => new Date());

  const activeOrganization = findOrganization(
    organizations.data ?? [],
    organizationId,
  );
  const activeOrganizationId =
    activeOrganization === null ? null : activeOrganization._id;
  const listQuery = useAssetListQuery(activeOrganizationId);
  const { filters } = listQuery;
  const queryOrganizationId = listQuery.isReady ? activeOrganizationId : null;
  const assets = useOrganizationAssets(queryOrganizationId, filters);
  const facets = useOrganizationAssetFacets(queryOrganizationId);
  const detail = useOrganizationAsset(queryOrganizationId, listQuery.assetId);
  useLoadRemainingPages(assets, filters.q.trim() !== "");

  const pages = assets.data === undefined ? [] : assets.data.pages;
  const loadedAssets = mergeAssetPages(pages);
  const visibleAssets = filterAssets(loadedAssets, filters.q);
  const visibleIds = visibleAssets.map((asset) => asset._id);
  const selection = useAssetSelection(visibleIds);

  const canWrite =
    activeOrganization !== null && canWriteAssets(activeOrganization.role);
  const currentUserId = user.data === undefined ? null : user.data.userId;
  const isSelectionMode = canWrite && selection.selectedIds.length > 0;
  const selectedAssets = visibleAssets.filter((asset) =>
    selection.selectedIds.includes(asset._id),
  );
  const isOrganizationMissing =
    listQuery.isReady && organizations.isSuccess && activeOrganization === null;
  const status = resolveOrganizationAssetsStatus({
    isOrganizationMissing,
    isPending:
      !listQuery.isReady ||
      organizations.isPending ||
      (activeOrganization !== null && assets.isPending),
    isError: organizations.isError || assets.isError,
    loadedCount: loadedAssets.length,
    visibleCount: visibleAssets.length,
    hasMorePages: assets.hasNextPage,
    hasFilters: hasActiveAssetFilters(filters),
  });
  const totals = resolveAssetTotals({
    pages,
    visibleAssets,
    query: filters.q,
  });
  const detailLookup = resolveDetailLookup(
    listQuery.assetId,
    loadedAssets,
    detail.lookup,
  );
  const canAutoLoad =
    status === "data" &&
    assets.hasNextPage &&
    !assets.isFetchingNextPage &&
    !assets.isFetchNextPageError;

  const handleLoadMore = () => assets.fetchNextPage();

  useLoadMoreWhenVisible(loadMoreRef, canAutoLoad, handleLoadMore);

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

  useWindowKeyDown(handleShortcut);

  const handleRetry = () =>
    Promise.all([
      organizations.isError ? organizations.refetch() : null,
      assets.isError ? assets.refetch() : null,
    ]);
  const handleClearFilters = () =>
    listQuery.setFilters(clearAssetFilters(filters));
  const handleClearSearch = () => listQuery.setQuery("");
  const handleSortChange = (sort: AssetSort) =>
    listQuery.setFilters({ ...filters, sort });
  const handleDeleteSelected = () => setAssetsToDelete(selectedAssets);
  const handleDeleteOne = (asset: AssetSummary) => setAssetsToDelete([asset]);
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

  return (
    <TooltipProvider>
      <div className="min-h-0 overflow-y-auto bg-bg">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
          <div className="sticky top-0 z-10 flex flex-col gap-3 bg-bg pt-6 pb-2">
            <div className="flex flex-col items-start gap-1">
              {activeOrganizationId !== null && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="-ml-2 gap-1 text-xs text-subtle"
                >
                  <Link href={buildOrganizationHref(activeOrganizationId)}>
                    <ChevronLeft aria-hidden="true" className="size-3.5" />
                    Projects
                  </Link>
                </Button>
              )}
              {activeOrganization !== null && (
                <span
                  className="max-w-full truncate text-xs text-subtle"
                  title={activeOrganization.name}
                >
                  {activeOrganization.name}
                </span>
              )}
              <h1 className="text-base font-semibold">Assets</h1>
              {totals !== null && (
                <span className="text-2xs text-faint tabular-nums">
                  {formatAssetTotals(totals)}
                </span>
              )}
            </div>
            {status !== "not-found" &&
              (isSelectionMode ? (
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
                  facets={facets.data === undefined ? null : facets.data}
                  currentUserId={currentUserId}
                  isDisabled={status === "loading"}
                  searchRef={searchRef}
                  onQueryChange={listQuery.setQuery}
                  onFiltersChange={listQuery.setFilters}
                />
              ))}
          </div>
          <AssetsStates
            status={status}
            view={filters.view}
            organizationId={activeOrganizationId}
            organizationName={
              activeOrganization === null ? null : activeOrganization.name
            }
            query={filters.q}
            isSearchError={assets.isFetchNextPageError}
            onRetry={handleRetry}
            onRetrySearch={handleLoadMore}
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
              {assets.isFetchingNextPage && (
                <AssetCardSkeletons count={NEXT_PAGE_SKELETONS} />
              )}
            </div>
          )}
          {status === "data" && filters.view === "list" && (
            <div role="table" aria-label="Assets" className="flex flex-col">
              <AssetListHeader
                sort={filters.sort}
                onSortChange={handleSortChange}
              />
              {visibleAssets.map((asset) => (
                <AssetRow
                  key={asset._id}
                  asset={asset}
                  now={now}
                  isSelected={selection.selectedIds.includes(asset._id)}
                  isSelectionMode={isSelectionMode}
                  canSelect={canWrite}
                  onOpen={listQuery.openAsset}
                  onToggle={selection.toggle}
                  onSelectRange={selection.selectRange}
                  onDelete={canWrite ? handleDeleteOne : null}
                />
              ))}
            </div>
          )}
          {status === "data" && assets.hasNextPage && (
            <div ref={loadMoreRef}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={assets.isFetchingNextPage}
                onClick={handleLoadMore}
                className="w-full text-xs"
              >
                {resolveLoadMoreLabel(
                  assets.isFetchingNextPage,
                  assets.isFetchNextPageError,
                )}
              </Button>
            </div>
          )}
        </div>
      </div>
      <AssetDetailDialog
        lookup={detailLookup}
        currentUserId={currentUserId}
        canWrite={canWrite}
        now={now}
        onClose={listQuery.closeAsset}
        onRetry={detail.retry}
        onDelete={handleDeleteOne}
      />
      <DeleteAssetsDialog
        assets={assetsToDelete}
        liveUsage={null}
        canWrite={canWrite}
        onClose={handleCloseDelete}
        onDeleted={handleDeleted}
      />
    </TooltipProvider>
  );
}
