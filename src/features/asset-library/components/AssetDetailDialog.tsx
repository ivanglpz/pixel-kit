/* eslint-disable @next/next/no-img-element -- asset previews come from the storage provider, a host next.config does not allow-list for next/image */
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatAssetType, useAssetUsage } from "@/features/assets";
import type { OrganizationAssetLookup } from "@/features/assets";
import { useAssetUsageFormat } from "@/features/asset-library/hooks/useAssetUsageFormat";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import type { AssetSummary } from "@/utils/assets";
import { formatBytes } from "@/utils/format-bytes";
import { buildProjectHref } from "@/utils/projectList";
import Link from "next/link";
import { AssetUploaderAvatar } from "./AssetUploaderAvatar";
import { useTranslations } from "next-intl";

interface AssetDetailDialogProps {
  readonly lookup: OrganizationAssetLookup | null;
  readonly currentUserId: string | null;
  readonly canWrite: boolean;
  readonly now: Date;
  readonly onClose: () => unknown;
  readonly onRetry: () => unknown;
  readonly onDelete: (asset: AssetSummary) => void;
}

interface AssetDetailBodyProps {
  readonly asset: AssetSummary;
  readonly currentUserId: string | null;
  readonly canWrite: boolean;
  readonly now: Date;
  readonly onDelete: (asset: AssetSummary) => void;
}

function AssetUsageDetail({ assetId }: { readonly assetId: string }) {
  const t = useTranslations("assets.detail");
  const { formatLayers, formatUsage } = useAssetUsageFormat();
  const assetUsage = useAssetUsage([assetId]);

  const usage =
    assetUsage.data === undefined
      ? undefined
      : assetUsage.data.find((candidate) => candidate.assetId === assetId);

  const handleRetry = () => assetUsage.refetch();

  if (assetUsage.isError) {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="text-xs text-subtle">{t("usageError")}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={handleRetry}
        >
          {t("tryAgain")}
        </Button>
      </div>
    );
  }
  if (assetUsage.isPending) {
    return (
      <span
        aria-hidden="true"
        className="block h-3 w-40 animate-pulse rounded-sm bg-field motion-reduce:animate-none"
      />
    );
  }
  if (usage === undefined || usage.layerCount === 0) {
    return <span className="text-xs">{t("notUsed")}</span>;
  }
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs">{formatUsage(usage, null)}</span>
      <ul className="flex flex-col gap-0.5">
        {usage.projects.map((project) => (
          <li
            key={project._id}
            className="flex min-w-0 items-center justify-between gap-3 text-xs"
          >
            <Link
              href={buildProjectHref(project._id)}
              title={project.name}
              className="truncate hover:underline"
            >
              {project.name}
            </Link>
            <span className="shrink-0 text-subtle tabular-nums">
              {formatLayers(project.layerCount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssetDetailBody({
  asset,
  currentUserId,
  canWrite,
  now,
  onDelete,
}: AssetDetailBodyProps) {
  const t = useTranslations("assets.detail");
  const { formatPastDate } = usePastDateFormat();

  const projectHref = buildProjectHref(asset.project._id);
  const uploaded = formatPastDate(asset.createdAt, now);
  const isOwnUpload =
    asset.uploadedBy !== null && asset.uploadedBy._id === currentUserId;

  const handleDelete = () => onDelete(asset);

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-field md:aspect-auto md:min-h-80">
          <img
            src={asset.url}
            alt={asset.name}
            decoding="async"
            className="max-h-full max-w-full object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <DialogTitle className="truncate" title={asset.name}>
            {asset.name}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("imageDetails")}
          </DialogDescription>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
            <dt className="text-2xs text-subtle">{t("project")}</dt>
            <dd className="min-w-0 text-xs">
              <Link
                href={projectHref}
                title={asset.project.name}
                className="block truncate hover:underline"
              >
                {asset.project.name}
              </Link>
            </dd>
            <dt className="text-2xs text-subtle">{t("type")}</dt>
            <dd className="text-xs">{formatAssetType(asset)}</dd>
            <dt className="text-2xs text-subtle">{t("size")}</dt>
            <dd className="text-xs tabular-nums">
              {formatBytes(asset.sizeBytes)}
            </dd>
            <dt className="text-2xs text-subtle">{t("dimensions")}</dt>
            <dd className="text-xs tabular-nums">
              {asset.width} × {asset.height}
            </dd>
            <dt className="text-2xs text-subtle">{t("uploadedBy")}</dt>
            <dd className="flex min-w-0 items-center gap-2 text-xs">
              {asset.uploadedBy === null ? (
                <span className="text-subtle">{t("unknown")}</span>
              ) : (
                <>
                  <AssetUploaderAvatar
                    fullName={asset.uploadedBy.fullName}
                    photoUrl={asset.uploadedBy.photoUrl}
                    className="size-5"
                  />
                  <span className="truncate" title={asset.uploadedBy.fullName}>
                    {asset.uploadedBy.fullName}
                  </span>
                  {isOwnUpload && (
                    <span className="shrink-0 rounded-full bg-field px-1.5 text-2xs text-subtle">
                      {t("you")}
                    </span>
                  )}
                </>
              )}
            </dd>
            <dt className="text-2xs text-subtle">{t("uploaded")}</dt>
            <dd className="text-xs">{uploaded.title}</dd>
            <dt className="text-2xs text-subtle">{t("usage")}</dt>
            <dd className="min-w-0">
              <AssetUsageDetail assetId={asset._id} />
            </dd>
          </dl>
        </div>
      </div>
      <DialogFooter className="items-center">
        <Button asChild variant="outline" size="sm" className="text-xs">
          <a href={asset.url} download={asset.name}>
            {t("download")}
          </a>
        </Button>
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link href={projectHref}>{t("openProject")}</Link>
        </Button>
        {canWrite ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="text-xs"
            onClick={handleDelete}
          >
            {t("deleteImage")}
          </Button>
        ) : (
          <p className="text-2xs text-subtle">{t("onlyEditors")}</p>
        )}
      </DialogFooter>
    </>
  );
}

export function AssetDetailDialog({
  lookup,
  currentUserId,
  canWrite,
  now,
  onClose,
  onRetry,
  onDelete,
}: AssetDetailDialogProps) {
  const t = useTranslations("assets.detail");
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) return null;
    return onClose();
  };

  return (
    <Dialog open={lookup !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl sm:max-w-3xl">
        {lookup !== null && lookup.kind === "found" && (
          <AssetDetailBody
            asset={lookup.asset}
            currentUserId={currentUserId}
            canWrite={canWrite}
            now={now}
            onDelete={onDelete}
          />
        )}
        {lookup !== null && lookup.kind === "loading" && (
          <div role="status" className="grid gap-6 md:grid-cols-2">
            <DialogTitle className="sr-only">{t("loading")}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("imageDetails")}
            </DialogDescription>
            <div className="aspect-square animate-pulse rounded-lg bg-field motion-reduce:animate-none md:aspect-auto md:min-h-80" />
            <div className="flex flex-col gap-3">
              <div className="h-4 w-2/3 animate-pulse rounded-sm bg-field motion-reduce:animate-none" />
              <div className="h-3 w-1/2 animate-pulse rounded-sm bg-field motion-reduce:animate-none" />
            </div>
          </div>
        )}
        {lookup !== null && lookup.kind === "error" && (
          <div className="flex flex-col items-start gap-3">
            <DialogTitle>{t("imageDetails")}</DialogTitle>
            <DialogDescription>{t("loadError")}</DialogDescription>
            <DialogFooter className="w-full">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                >
                  {t("close")}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={onRetry}
              >
                {t("tryAgain")}
              </Button>
            </DialogFooter>
          </div>
        )}
        {lookup !== null && lookup.kind === "not-found" && (
          <div className="flex flex-col items-start gap-3">
            <DialogTitle>{t("notFoundTitle")}</DialogTitle>
            <DialogDescription>{t("notFoundDescription")}</DialogDescription>
            <DialogFooter className="w-full">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  {t("close")}
                </Button>
              </DialogClose>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
