import { OrganizationNotFoundState } from "@/components/dashboard/OrganizationNotFoundState";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type {
  AssetListView,
  OrganizationAssetsStatus,
} from "@/utils/assetList";
import { buildOrganizationHref } from "@/utils/organizationRoutes";
import { Images } from "lucide-react";
import Link from "next/link";
import { ASSET_GRID_CLASS } from "./AssetCard";

const GRID_SKELETON_KEYS = Array.from(
  { length: 12 },
  (_, index) => `asset-card-skeleton-${index}`,
);
const LIST_SKELETON_KEYS = Array.from(
  { length: 8 },
  (_, index) => `asset-row-skeleton-${index}`,
);

interface AssetsStatesProps {
  readonly status: OrganizationAssetsStatus;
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

export function AssetCardSkeletons({ count }: { readonly count: number }) {
  return GRID_SKELETON_KEYS.slice(0, count).map((key) => (
    <div
      key={key}
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-1.5 motion-reduce:animate-none"
    >
      <div className="aspect-[4/3] rounded-lg border border-edge bg-field" />
      <div className="h-3 w-2/3 rounded-sm bg-field" />
      <div className="h-2.5 w-1/3 rounded-sm bg-field" />
    </div>
  ));
}

function AssetsLoadingState({ view }: { readonly view: AssetListView }) {
  if (view === "grid") {
    return (
      <div role="status" className={ASSET_GRID_CLASS}>
        <span className="sr-only">Loading assets</span>
        <AssetCardSkeletons count={GRID_SKELETON_KEYS.length} />
      </div>
    );
  }
  return (
    <div role="status" className="flex flex-col">
      <span className="sr-only">Loading assets</span>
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
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-field">
        <Images aria-hidden="true" className="size-5 text-faint" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold">
          {organizationName === null ? (
            "No assets yet"
          ) : (
            <>
              No assets in{" "}
              <span
                className="inline-block max-w-64 truncate align-bottom"
                title={organizationName}
              >
                {organizationName}
              </span>{" "}
              yet
            </>
          )}
        </p>
        <p className="text-xs text-subtle">
          Images you upload to a project show up here.
        </p>
      </div>
      {organizationId !== null && (
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link href={buildOrganizationHref(organizationId)}>
            Go to projects
          </Link>
        </Button>
      )}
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
      {status === "error" && (
        <Alert
          variant="destructive"
          className="flex max-w-md items-center justify-between gap-3"
        >
          <span>We couldn&apos;t load the assets.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs text-text"
            onClick={onRetry}
          >
            Try again
          </Button>
        </Alert>
      )}
      {status === "empty" && (
        <AssetsEmptyState
          organizationId={organizationId}
          organizationName={organizationName}
        />
      )}
      {status === "searching" && (
        <div
          role="status"
          className="flex flex-col items-center gap-2 py-16 text-center"
        >
          <p className="text-xs text-subtle">
            {isSearchError
              ? "We couldn't load the rest of the images to search them."
              : "Searching all images..."}
          </p>
          {isSearchError && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={onRetrySearch}
            >
              Try again
            </Button>
          )}
        </div>
      )}
      {status === "no-results" && (
        <div
          role="status"
          className="flex flex-col items-center gap-2 py-16 text-center"
        >
          <p className="text-xs text-subtle">No assets match your filters.</p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={onClearFilters}
            >
              Clear filters
            </Button>
            {query.trim() !== "" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={onClearSearch}
              >
                Clear search
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
