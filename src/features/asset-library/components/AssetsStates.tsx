import { renderTruncatedName } from "@/components/truncated-rich-name";
import { OrganizationNotFoundState } from "@/features/organizations";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AssetListStatus, AssetListView } from "@/features/assets";
import { buildOrganizationHref } from "@/config/routes";
import { Images } from "lucide-react";
import Link from "next/link";
import { ASSET_GRID_CLASS } from "./AssetCard";
import {
  AssetCardSkeletons,
  ASSET_CARD_SKELETON_MAX,
} from "./AssetCardSkeletons";
import { useTranslations } from "next-intl";

const LIST_SKELETON_KEYS = Array.from(
  { length: 8 },
  (_, index) => `asset-row-skeleton-${index}`,
);

interface AssetsStatesProps {
  readonly status: AssetListStatus | "not-found";
  readonly view: AssetListView;
  readonly organizationId: string | null;
  readonly organizationName: string | null;
  readonly query: string;
  readonly isSearchError: boolean;
  readonly onRetry: () => unknown;
  readonly onRetrySearch: () => unknown;
  readonly onClearFilters: () => unknown;
  readonly onClearSearch: () => unknown;
}

function AssetsLoadingState({ view }: { readonly view: AssetListView }) {
  const t = useTranslations("assets.states");
  if (view === "grid") {
    return (
      <div role="status" className={ASSET_GRID_CLASS}>
        <span className="sr-only">{t("loading")}</span>
        <AssetCardSkeletons count={ASSET_CARD_SKELETON_MAX} />
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">{t("loading")}</span>
      {LIST_SKELETON_KEYS.map((key) => (
        <div
          key={key}
          aria-hidden="true"
          className="flex h-14 animate-pulse items-center gap-3 border-b border-edge px-3 motion-reduce:animate-none"
        >
          <div className="size-4 rounded-sm bg-field" />
          <div className="size-10 rounded-md bg-field" />
          <div className="h-3 w-1/3 rounded-sm bg-field" />
        </div>
      ))}
    </div>
  );
}

function AssetsEmptyState({
  organizationId,
  organizationName,
}: {
  readonly organizationId: string | null;
  readonly organizationName: string | null;
}) {
  const t = useTranslations("assets.states");
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Images aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p
          className="text-sm font-semibold"
          title={organizationName === null ? undefined : organizationName}
        >
          {organizationName === null
            ? t("emptyTitle")
            : t.rich("emptyTitleIn", {
                name: organizationName,
                organization: renderTruncatedName,
              })}
        </p>
        <p className="text-xs text-subtle">{t("emptyDescription")}</p>
      </div>
      {organizationId !== null && (
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link href={buildOrganizationHref(organizationId)}>
            {t("goToProjects")}
          </Link>
        </Button>
      )}
    </div>
  );
}

function AssetsErrorState({ onRetry }: { readonly onRetry: () => unknown }) {
  const t = useTranslations("assets.states");
  return (
    <Alert
      variant="destructive"
      className="flex max-w-md items-center justify-between gap-3"
    >
      <span>{t("loadError")}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-xs text-text"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </Alert>
  );
}

interface AssetsSearchingStateProps {
  readonly isSearchError: boolean;
  readonly onRetrySearch: () => unknown;
}

function AssetsSearchingState({
  isSearchError,
  onRetrySearch,
}: AssetsSearchingStateProps) {
  const t = useTranslations("assets.states");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 py-16 text-center"
    >
      <p className="text-xs text-subtle">
        {isSearchError ? t("searchError") : t("searching")}
      </p>
      {isSearchError && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          onClick={onRetrySearch}
        >
          {t("tryAgain")}
        </Button>
      )}
    </div>
  );
}

interface AssetsNoResultsStateProps {
  readonly query: string;
  readonly onClearFilters: () => unknown;
  readonly onClearSearch: () => unknown;
}

function AssetsNoResultsState({
  query,
  onClearFilters,
  onClearSearch,
}: AssetsNoResultsStateProps) {
  const t = useTranslations("assets.states");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 py-16 text-center"
    >
      <p className="text-xs text-subtle">{t("noMatch")}</p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          onClick={onClearFilters}
        >
          {t("clearFilters")}
        </Button>
        {query.trim() !== "" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={onClearSearch}
          >
            {t("clearSearch")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function AssetsStates({
  status,
  view,
  organizationId,
  organizationName,
  query,
  isSearchError,
  onRetry,
  onRetrySearch,
  onClearFilters,
  onClearSearch,
}: AssetsStatesProps) {
  return (
    <>
      {status === "loading" && <AssetsLoadingState view={view} />}
      {status === "not-found" && <OrganizationNotFoundState />}
      {status === "error" && <AssetsErrorState onRetry={onRetry} />}
      {status === "empty" && (
        <AssetsEmptyState
          organizationId={organizationId}
          organizationName={organizationName}
        />
      )}
      {status === "searching" && (
        <AssetsSearchingState
          isSearchError={isSearchError}
          onRetrySearch={onRetrySearch}
        />
      )}
      {status === "no-results" && (
        <AssetsNoResultsState
          query={query}
          onClearFilters={onClearFilters}
          onClearSearch={onClearSearch}
        />
      )}
    </>
  );
}
