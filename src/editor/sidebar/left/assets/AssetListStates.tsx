import { Button } from "@/components/ui/button";
import { ASSET_UPLOAD_LIMITS_HINT } from "@/utils/assetUploads";
import { ImagePlus } from "lucide-react";

export function AssetsLoadError({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <p className="text-xs text-text">We couldn&apos;t load the assets.</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

interface AssetsEmptyProps {
  readonly canUpload: boolean;
  readonly onUpload: () => void;
}

export function AssetsEmpty({ canUpload, onUpload }: AssetsEmptyProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-8 text-center"
    >
      <ImagePlus aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">No images yet</p>
      {canUpload ? (
        <>
          <p className="text-2xs text-subtle">
            Drop images here or paste them on the canvas.
          </p>
          <Button
            type="button"
            size="sm"
            className="mt-2 bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={onUpload}
          >
            Upload images
          </Button>
          <p className="mt-1 text-2xs text-faint">{ASSET_UPLOAD_LIMITS_HINT}</p>
        </>
      ) : (
        <p className="text-2xs text-subtle">
          Images added to this project will show up here.
        </p>
      )}
    </div>
  );
}

interface AssetsNoResultsProps {
  readonly query: string;
  readonly onClear: () => void;
}

export function AssetsNoResults({ query, onClear }: AssetsNoResultsProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs break-words text-subtle">
        No assets match &quot;{query.trim()}&quot;.
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        Clear search
      </Button>
    </div>
  );
}

interface AssetsSearchingProps {
  readonly isError: boolean;
  readonly onRetry: () => void;
}

export function AssetsSearching({ isError, onRetry }: AssetsSearchingProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs text-subtle">
        {isError
          ? "We couldn't load the rest of the images to search them."
          : "Searching all images..."}
      </p>
      {isError && (
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

interface LoadMoreAssetsProps {
  readonly isFetching: boolean;
  readonly isError: boolean;
  readonly onLoadMore: () => void;
}

export function LoadMoreAssets({
  isFetching,
  isError,
  onLoadMore,
}: LoadMoreAssetsProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isFetching}
      onClick={onLoadMore}
      className="w-full text-xs"
    >
      {isFetching && "Loading..."}
      {!isFetching && (isError ? "Try again" : "Load more")}
    </Button>
  );
}
