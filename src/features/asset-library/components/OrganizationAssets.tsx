import { Button } from "@/components/ui/button";
import { useAssetSelection } from "@/features/asset-library/hooks/useAssetSelection";
import { useLoadMoreWhenVisible } from "@/hooks/useLoadMoreWhenVisible";
import { useOrganizationAssetList } from "@/features/asset-library/hooks/useOrganizationAssetList";
import { useUser } from "@/features/account";
import { useWindowKeyDown } from "@/hooks/useWindowKeyDown";
import type { DeepReadonly } from "@/domain/readonly";
import type { OrganizationSummary } from "@/domain/organizations";
import { clearAssetFilters } from "@/features/assets";
import type { AssetDeletionSummary } from "@/features/assets";
import { formatBytes } from "@/utils/format-bytes";
import {
  canWriteAssets,
  type AssetSort,
  type AssetSummary,
} from "@/domain/assets";
import { buildOrganizationHref } from "@/config/routes";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type RefObject } from "react";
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

type AssetListState = DeepReadonly<ReturnType<typeof useOrganizationAssetList>>;
type AssetSelectionState = DeepReadonly<ReturnType<typeof useAssetSelection>>;
type AssetDeletionState = DeepReadonly<ReturnType<typeof useAssetDeletion>>;

interface AssetsSession {
  readonly canWrite: boolean;
  readonly currentUserId: string | null;
  readonly isSelectionMode: boolean;
  readonly now: Date;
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

function useAssetDeletion(
  assetList: AssetListState,
  selection: AssetSelectionState,
) {
  const [assetsToDelete, setAssetsToDelete] = useState<readonly AssetSummary[]>(
    [],
  );
  const { listQuery, visibleAssets } = assetList;
  const selectedAssets = visibleAssets.filter((asset) =>
    selection.selectedIds.includes(asset._id),
  );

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

  return {
    assetsToDelete,
    handleDeleteSelected,
    handleDeleteAsset,
    handleDeleteById,
    handleCloseDelete,
    handleDeleted,
  };
}

function isShortcutBlocked(event: KeyboardEvent): boolean {
  return (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isDialogOpen()
  );
}

function useAssetShortcuts(
  searchRef: RefObject<HTMLInputElement | null>,
  isSelectionMode: boolean,
  onClearSelection: () => void,
) {
  const handleShortcut = (event: KeyboardEvent) => {
    if (isShortcutBlocked(event)) return;
    if (event.key === "Escape" && isSelectionMode) {
      event.preventDefault();
      onClearSelection();
      return;
    }
    if (event.key !== "/" || isTypingTarget(event.target)) return;
    if (searchRef.current === null) return;
    event.preventDefault();
    searchRef.current.focus();
  };

  useWindowKeyDown(handleShortcut);
}

function useAutoLoadMore(
  assetList: AssetListState,
  loadMoreRef: RefObject<HTMLDivElement | null>,
) {
  const canAutoLoad =
    assetList.status === "data" &&
    assetList.hasNextPage &&
    !assetList.isFetchingNextPage &&
    !assetList.isFetchNextPageError;

  useLoadMoreWhenVisible(loadMoreRef, canAutoLoad, assetList.loadMore);
}

interface AssetsTitleProps {
  readonly organization: OrganizationSummary;
  readonly totals: AssetListState["totals"];
}

function AssetsTitle({ organization, totals }: AssetsTitleProps) {
  const t = useTranslations("assets");
  return (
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
      {totals !== null && (
        <span className="text-2xs text-faint tabular-nums">
          {t("totals", {
            count: totals.count,
            size: formatBytes(totals.bytes),
          })}
        </span>
      )}
    </div>
  );
}

interface AssetsHeaderProps {
  readonly organization: OrganizationSummary;
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly session: AssetsSession;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onDeleteSelected: () => void;
}

function AssetsHeader({
  organization,
  assetList,
  selection,
  session,
  searchRef,
  onDeleteSelected,
}: AssetsHeaderProps) {
  const { listQuery, status } = assetList;
  return (
    <div className="sticky top-0 z-10 flex flex-col gap-3 bg-bg pt-6 pb-2">
      <AssetsTitle organization={organization} totals={assetList.totals} />
      {session.isSelectionMode ? (
        <AssetsSelectionBar
          selectedCount={selection.selectedIds.length}
          loadedCount={assetList.visibleAssets.length}
          onSelectAll={selection.selectAll}
          onClear={selection.clear}
          onDelete={onDeleteSelected}
        />
      ) : (
        <AssetsToolbar
          filters={listQuery.filters}
          facets={assetList.facets}
          currentUserId={session.currentUserId}
          isDisabled={status === "loading"}
          searchRef={searchRef}
          onQueryChange={listQuery.setQuery}
          onFiltersChange={listQuery.setFilters}
        />
      )}
    </div>
  );
}

interface AssetsStatusProps {
  readonly organization: OrganizationSummary;
  readonly assetList: AssetListState;
}

function AssetsStatus({ organization, assetList }: AssetsStatusProps) {
  const { listQuery, status } = assetList;
  const { filters } = listQuery;

  const handleClearFilters = () =>
    listQuery.setFilters(clearAssetFilters(filters));
  const handleClearSearch = () => listQuery.setQuery("");

  return (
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
  );
}

interface AssetsGridProps {
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly session: AssetsSession;
}

function AssetsGrid({ assetList, selection, session }: AssetsGridProps) {
  return (
    <div className={ASSET_GRID_CLASS}>
      {assetList.visibleAssets.map((asset) => (
        <AssetCard
          key={asset._id}
          asset={asset}
          isSelected={selection.selectedIds.includes(asset._id)}
          isSelectionMode={session.isSelectionMode}
          canSelect={session.canWrite}
          onOpen={assetList.listQuery.openAsset}
          onToggle={selection.toggle}
          onSelectRange={selection.selectRange}
        />
      ))}
      {assetList.isFetchingNextPage && (
        <AssetCardSkeletons count={NEXT_PAGE_SKELETONS} />
      )}
    </div>
  );
}

interface AssetsTableProps {
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly deletion: AssetDeletionState;
  readonly session: AssetsSession;
}

function AssetsTable({
  assetList,
  selection,
  deletion,
  session,
}: AssetsTableProps) {
  const t = useTranslations("assets");
  const { listQuery, visibleAssets } = assetList;

  const handleSortChange = (sort: AssetSort) =>
    listQuery.setFilters({ ...listQuery.filters, sort });

  return (
    <div role="table" aria-label={t("title")} className="flex flex-col">
      <AssetListHeader
        sort={listQuery.filters.sort}
        onSortChange={handleSortChange}
      />
      {visibleAssets.map((asset) => (
        <AssetRow
          key={asset._id}
          asset={asset}
          downloadHref={asset.url}
          now={session.now}
          isSelected={selection.selectedIds.includes(asset._id)}
          isSelectionMode={session.isSelectionMode}
          canSelect={session.canWrite}
          onOpen={listQuery.openAsset}
          onToggle={selection.toggle}
          onSelectRange={selection.selectRange}
          onDelete={session.canWrite ? deletion.handleDeleteById : null}
        />
      ))}
    </div>
  );
}

interface AssetsResultsProps {
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly deletion: AssetDeletionState;
  readonly session: AssetsSession;
}

function AssetsResults({
  assetList,
  selection,
  deletion,
  session,
}: AssetsResultsProps) {
  if (assetList.status !== "data") return null;
  if (assetList.listQuery.filters.view === "grid") {
    return (
      <AssetsGrid
        assetList={assetList}
        selection={selection}
        session={session}
      />
    );
  }
  return (
    <AssetsTable
      assetList={assetList}
      selection={selection}
      deletion={deletion}
      session={session}
    />
  );
}

interface AssetsLoadMoreProps {
  readonly assetList: AssetListState;
  readonly loadMoreRef: RefObject<HTMLDivElement | null>;
}

function AssetsLoadMore({ assetList, loadMoreRef }: AssetsLoadMoreProps) {
  const t = useTranslations("assets");
  return (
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
  );
}

interface AssetsBodyProps {
  readonly organization: OrganizationSummary;
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly deletion: AssetDeletionState;
  readonly session: AssetsSession;
  readonly loadMoreRef: RefObject<HTMLDivElement | null>;
}

function AssetsBody({
  organization,
  assetList,
  selection,
  deletion,
  session,
  loadMoreRef,
}: AssetsBodyProps) {
  return (
    <>
      <AssetsStatus organization={organization} assetList={assetList} />
      <AssetsResults
        assetList={assetList}
        selection={selection}
        deletion={deletion}
        session={session}
      />
      {assetList.status === "data" && assetList.hasNextPage && (
        <AssetsLoadMore assetList={assetList} loadMoreRef={loadMoreRef} />
      )}
    </>
  );
}

interface AssetsContentProps {
  readonly organization: OrganizationSummary;
  readonly assetList: AssetListState;
  readonly selection: AssetSelectionState;
  readonly deletion: AssetDeletionState;
  readonly session: AssetsSession;
}

function AssetsContent({
  organization,
  assetList,
  selection,
  deletion,
  session,
}: AssetsContentProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useAutoLoadMore(assetList, loadMoreRef);
  useAssetShortcuts(searchRef, session.isSelectionMode, selection.clear);

  return (
    <div className="min-h-0 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 pb-6">
        <AssetsHeader
          organization={organization}
          assetList={assetList}
          selection={selection}
          session={session}
          searchRef={searchRef}
          onDeleteSelected={deletion.handleDeleteSelected}
        />
        <AssetsBody
          organization={organization}
          assetList={assetList}
          selection={selection}
          deletion={deletion}
          session={session}
          loadMoreRef={loadMoreRef}
        />
      </div>
    </div>
  );
}

interface AssetsDialogsProps {
  readonly assetList: AssetListState;
  readonly deletion: AssetDeletionState;
  readonly session: AssetsSession;
}

function AssetsDialogs({ assetList, deletion, session }: AssetsDialogsProps) {
  return (
    <>
      <AssetDetailDialog
        lookup={assetList.detailLookup}
        currentUserId={session.currentUserId}
        canWrite={session.canWrite}
        now={session.now}
        onClose={assetList.listQuery.closeAsset}
        onRetry={assetList.retryDetail}
        onDelete={deletion.handleDeleteAsset}
      />
      <DeleteAssetsDialog
        assets={deletion.assetsToDelete}
        liveUsage={null}
        canWrite={session.canWrite}
        onClose={deletion.handleCloseDelete}
        onDeleted={deletion.handleDeleted}
      />
    </>
  );
}

export function OrganizationAssets({ organization }: OrganizationAssetsProps) {
  const [now] = useState(() => new Date());

  const user = useUser();
  const assetList = useOrganizationAssetList(organization._id);
  const selection = useAssetSelection(
    assetList.visibleAssets.map((asset) => asset._id),
  );
  const deletion = useAssetDeletion(assetList, selection);

  const canWrite = canWriteAssets(organization.role);
  const currentUserId = user.data === undefined ? null : user.data.userId;
  const isSelectionMode = canWrite && selection.selectedIds.length > 0;
  const session = { canWrite, currentUserId, isSelectionMode, now };

  return (
    <>
      <AssetsContent
        organization={organization}
        assetList={assetList}
        selection={selection}
        deletion={deletion}
        session={session}
      />
      <AssetsDialogs
        assetList={assetList}
        deletion={deletion}
        session={session}
      />
    </>
  );
}
