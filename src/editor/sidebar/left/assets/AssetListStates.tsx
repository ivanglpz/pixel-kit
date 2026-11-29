import { Button } from "@/components/ui/button";
import { ImagePlus } from "lucide-react";
import { useTranslations } from "next-intl";

export function AssetsLoadError({ onRetry }: { readonly onRetry: () => void }) {
  const t = useTranslations("editor.assets");
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <p className="text-xs text-text">{t("loadError")}</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}

interface AssetsEmptyProps {
  readonly canUpload: boolean;
  readonly onUpload: () => void;
}

export function AssetsEmpty({ canUpload, onUpload }: AssetsEmptyProps) {
  const tUploads = useTranslations("assets.uploads");
  const t = useTranslations("editor.assets");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-1 px-4 py-8 text-center"
    >
      <ImagePlus aria-hidden="true" size={20} className="text-faint" />
      <p className="text-xs font-medium text-text">{t("emptyTitle")}</p>
      {canUpload ? (
        <>
          <p className="text-2xs text-subtle">{t("emptyDescription")}</p>
          <Button
            type="button"
            size="sm"
            className="mt-2 bg-brand text-xs text-on-brand hover:bg-brand/90"
            onClick={onUpload}
          >
            {t("upload")}
          </Button>
          <p className="mt-1 text-2xs text-faint">{tUploads("limitsHint")}</p>
        </>
      ) : (
        <p className="text-2xs text-subtle">{t("emptyReadOnly")}</p>
      )}
    </div>
  );
}

interface AssetsNoResultsProps {
  readonly query: string;
  readonly onClear: () => void;
}

export function AssetsNoResults({ query, onClear }: AssetsNoResultsProps) {
  const t = useTranslations("editor.assets");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs break-words text-subtle">
        {t("noMatch", { query: query.trim() })}
      </p>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        {t("clearSearch")}
      </Button>
    </div>
  );
}

interface AssetsSearchingProps {
  readonly isError: boolean;
  readonly onRetry: () => void;
}

export function AssetsSearching({ isError, onRetry }: AssetsSearchingProps) {
  const t = useTranslations("editor.assets");
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-2 px-4 py-8 text-center"
    >
      <p className="text-xs text-subtle">
        {isError ? t("searchError") : t("searching")}
      </p>
      {isError && (
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          {t("tryAgain")}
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
  const t = useTranslations("editor.assets");
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={isFetching}
      onClick={onLoadMore}
      className="w-full text-xs"
    >
      {isFetching && t("loadMore.loading")}
      {!isFetching && (isError ? t("loadMore.retry") : t("loadMore.more"))}
    </Button>
  );
}
