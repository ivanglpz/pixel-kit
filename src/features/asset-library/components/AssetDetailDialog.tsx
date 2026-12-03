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
import { useAssetUsageFormat } from "@/features/assets";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import type { AssetSummary, AssetUsage } from "@/domain/assets";
import { formatBytes } from "@/utils/format-bytes";
import { buildProjectHref } from "@/config/routes";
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

function AssetUsageError({ onRetry }: { readonly onRetry: () => unknown }) {
  const t = useTranslations("assets.detail");
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-xs text-subtle">{t("usageError")}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs"
        onClick={onRetry}
      >
        {t("tryAgain")}
      </Button>
    </div>
  );
}

function AssetUsageProjects({ usage }: { readonly usage: AssetUsage }) {
  const { formatLayers, formatUsage } = useAssetUsageFormat();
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

function AssetUsageDetail({ assetId }: { readonly assetId: string }) {
  const t = useTranslations("assets.detail");
  const assetUsage = useAssetUsage([assetId]);

  const usage =
    assetUsage.data === undefined
      ? undefined
      : assetUsage.data.find((candidate) => candidate.assetId === assetId);

  const handleRetry = () => assetUsage.refetch();

  if (assetUsage.isError) {
    return <AssetUsageError onRetry={handleRetry} />;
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
  return <AssetUsageProjects usage={usage} />;
}

interface AssetUploadedByProps {
  readonly uploadedBy: AssetSummary["uploadedBy"];
  readonly isOwnUpload: boolean;
}

function AssetUploadedBy({ uploadedBy, isOwnUpload }: AssetUploadedByProps) {
  const t = useTranslations("assets.detail");
  if (uploadedBy === null) {
    return <span className="text-subtle">{t("unknown")}</span>;
  }
  return (
    <>
      <AssetUploaderAvatar
        fullName={uploadedBy.fullName}
        photoUrl={uploadedBy.photoUrl}
        className="size-5"
      />
      <span className="truncate" title={uploadedBy.fullName}>
        {uploadedBy.fullName}
      </span>
      {isOwnUpload && (
        <span className="shrink-0 rounded-full bg-field px-1.5 text-2xs text-subtle">
          {t("you")}
        </span>
      )}
    </>
  );
}

interface AssetDetailFieldsProps {
  readonly asset: AssetSummary;
  readonly currentUserId: string | null;
  readonly now: Date;
}

function AssetDetailBasics({ asset }: { readonly asset: AssetSummary }) {
  const t = useTranslations("assets.detail");
  return (
    <>
      <dt className="text-2xs text-subtle">{t("project")}</dt>
      <dd className="min-w-0 text-xs">
        <Link
          href={buildProjectHref(asset.project._id)}
          title={asset.project.name}
          className="block truncate hover:underline"
        >
          {asset.project.name}
        </Link>
      </dd>
      <dt className="text-2xs text-subtle">{t("type")}</dt>
      <dd className="text-xs">{formatAssetType(asset)}</dd>
      <dt className="text-2xs text-subtle">{t("size")}</dt>
      <dd className="text-xs tabular-nums">{formatBytes(asset.sizeBytes)}</dd>
      <dt className="text-2xs text-subtle">{t("dimensions")}</dt>
      <dd className="text-xs tabular-nums">
        {asset.width} × {asset.height}
      </dd>
    </>
  );
}

function AssetDetailFields({
  asset,
  currentUserId,
  now,
}: AssetDetailFieldsProps) {
  const t = useTranslations("assets.detail");
  const { formatPastDate } = usePastDateFormat();

  const uploaded = formatPastDate(asset.createdAt, now);
  const isOwnUpload =
    asset.uploadedBy !== null && asset.uploadedBy._id === currentUserId;

  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2">
      <AssetDetailBasics asset={asset} />
      <dt className="text-2xs text-subtle">{t("uploadedBy")}</dt>
      <dd className="flex min-w-0 items-center gap-2 text-xs">
        <AssetUploadedBy
          uploadedBy={asset.uploadedBy}
          isOwnUpload={isOwnUpload}
        />
      </dd>
      <dt className="text-2xs text-subtle">{t("uploaded")}</dt>
      <dd className="text-xs">{uploaded.title}</dd>
      <dt className="text-2xs text-subtle">{t("usage")}</dt>
      <dd className="min-w-0">
        <AssetUsageDetail assetId={asset._id} />
      </dd>
    </dl>
  );
}

interface AssetDetailFooterProps {
  readonly asset: AssetSummary;
  readonly canWrite: boolean;
  readonly onDelete: (asset: AssetSummary) => void;
}

function AssetDetailFooter({
  asset,
  canWrite,
  onDelete,
}: AssetDetailFooterProps) {
  const t = useTranslations("assets.detail");

  const handleDelete = () => onDelete(asset);

  return (
    <DialogFooter className="items-center">
      <Button asChild variant="outline" size="sm" className="text-xs">
        <a href={asset.url} download={asset.name}>
          {t("download")}
        </a>
      </Button>
      <Button asChild variant="outline" size="sm" className="text-xs">
        <Link href={buildProjectHref(asset.project._id)}>
          {t("openProject")}
        </Link>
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
  );
}

function AssetDetailPreview({
  url,
  name,
}: {
  readonly url: string;
  readonly name: string;
}) {
  return (
    <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-field md:aspect-auto md:min-h-80">
      <img
        src={url}
        alt={name}
        decoding="async"
        className="max-h-full max-w-full object-contain"
      />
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

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <AssetDetailPreview url={asset.url} name={asset.name} />
        <div className="flex min-w-0 flex-col gap-4">
          <DialogTitle className="truncate" title={asset.name}>
            {asset.name}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("imageDetails")}
          </DialogDescription>
          <AssetDetailFields
            asset={asset}
            currentUserId={currentUserId}
            now={now}
          />
        </div>
      </div>
      <AssetDetailFooter
        asset={asset}
        canWrite={canWrite}
        onDelete={onDelete}
      />
    </>
  );
}

function AssetDetailLoading() {
  const t = useTranslations("assets.detail");
  return (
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
  );
}

function AssetDetailError({ onRetry }: { readonly onRetry: () => unknown }) {
  const t = useTranslations("assets.detail");
  return (
    <div className="flex flex-col items-start gap-3">
      <DialogTitle>{t("imageDetails")}</DialogTitle>
      <DialogDescription>{t("loadError")}</DialogDescription>
      <DialogFooter className="w-full">
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="sm" className="text-xs">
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
  );
}

function AssetDetailNotFound() {
  const t = useTranslations("assets.detail");
  return (
    <div className="flex flex-col items-start gap-3">
      <DialogTitle>{t("notFoundTitle")}</DialogTitle>
      <DialogDescription>{t("notFoundDescription")}</DialogDescription>
      <DialogFooter className="w-full">
        <DialogClose asChild>
          <Button type="button" variant="outline" size="sm" className="text-xs">
            {t("close")}
          </Button>
        </DialogClose>
      </DialogFooter>
    </div>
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
        {lookup !== null && lookup.kind === "loading" && <AssetDetailLoading />}
        {lookup !== null && lookup.kind === "error" && (
          <AssetDetailError onRetry={onRetry} />
        )}
        {lookup !== null && lookup.kind === "not-found" && (
          <AssetDetailNotFound />
        )}
      </DialogContent>
    </Dialog>
  );
}
