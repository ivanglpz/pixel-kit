/* eslint-disable @next/next/no-img-element -- asset thumbnails come from the storage provider, a host next.config does not allow-list for next/image */
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatAssetType, isRangeSelection } from "@/utils/assetList";
import type { AssetSummary } from "@/utils/assets";
import { formatBytes } from "@/utils/format-bytes";
import { buildProjectHref } from "@/utils/projectList";
import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import type { ChangeEvent, MouseEvent as ReactMouseEvent } from "react";
import { usePastDateFormat } from "@/hooks/usePastDateFormat";
import { AssetUploaderAvatar } from "./AssetUploaderAvatar";
import { useTranslations } from "next-intl";

export const ASSET_ROW_GRID_CLASS =
  "grid grid-cols-[16px_minmax(0,1fr)_28px] items-center gap-3 md:grid-cols-[16px_minmax(0,1fr)_160px_120px_28px] lg:grid-cols-[16px_minmax(0,1fr)_160px_80px_100px_160px_120px_28px]";

export type AssetRowItem = Pick<
  AssetSummary,
  | "_id"
  | "name"
  | "thumbnailUrl"
  | "width"
  | "height"
  | "sizeBytes"
  | "mimeType"
  | "fileType"
  | "project"
  | "uploadedBy"
  | "createdAt"
>;

interface AssetRowProps {
  readonly asset: AssetRowItem;
  readonly downloadHref: string;
  readonly now: Date;
  readonly isSelected: boolean;
  readonly isSelectionMode: boolean;
  readonly canSelect: boolean;
  readonly onOpen: (assetId: string) => unknown;
  readonly onToggle: (assetId: string) => void;
  readonly onSelectRange: (assetId: string) => void;
  readonly onDelete: ((assetId: string) => void) | null;
}

export function AssetRow({
  asset,
  downloadHref,
  now,
  isSelected,
  isSelectionMode,
  canSelect,
  onOpen,
  onToggle,
  onSelectRange,
  onDelete,
}: AssetRowProps) {
  const t = useTranslations("assets.item");
  const { formatPastDate } = usePastDateFormat();

  const uploaded = formatPastDate(asset.createdAt, now);
  const projectHref = buildProjectHref(asset.project._id);
  const dimensions = `${asset.width} × ${asset.height}`;

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (canSelect && event.shiftKey) return onSelectRange(asset._id);
    if (canSelect && isSelectionMode) return onToggle(asset._id);
    return onOpen(asset._id);
  };

  const handleCheckboxChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isRangeSelection(event.nativeEvent)) {
      onSelectRange(asset._id);
      return;
    }
    onToggle(asset._id);
  };

  const handleViewDetails = () => onOpen(asset._id);
  const handleDelete = () => {
    if (onDelete !== null) onDelete(asset._id);
  };

  return (
    <div
      role="row"
      className={cn(
        ASSET_ROW_GRID_CLASS,
        "h-14 border-b border-edge px-3 transition-colors hover:bg-field-hover motion-reduce:transition-none",
        isSelected && "bg-selected",
      )}
    >
      <span role="cell" className="flex items-center">
        {canSelect && (
          <input
            type="checkbox"
            aria-label={t("select", { name: asset.name })}
            checked={isSelected}
            onChange={handleCheckboxChange}
            className="size-4 accent-brand"
          />
        )}
      </span>
      <span role="cell" className="min-w-0">
        <button
          type="button"
          aria-label={t("open", { name: asset.name })}
          onClick={handleClick}
          className="flex w-full min-w-0 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <img
            src={asset.thumbnailUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-10 shrink-0 rounded-md bg-field object-contain"
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-medium" title={asset.name}>
              {asset.name}
            </span>
            <span className="truncate text-2xs text-subtle">
              {formatAssetType(asset)}
              <span className="md:hidden"> · {asset.project.name}</span>
            </span>
          </span>
        </button>
      </span>
      <span role="cell" className="hidden min-w-0 md:block">
        <Link
          href={projectHref}
          title={asset.project.name}
          className="block truncate text-xs text-text hover:underline"
        >
          {asset.project.name}
        </Link>
      </span>
      <span
        role="cell"
        className="hidden text-xs text-subtle tabular-nums lg:block"
      >
        {formatBytes(asset.sizeBytes)}
      </span>
      <span
        role="cell"
        className="hidden text-xs text-subtle tabular-nums lg:block"
      >
        {dimensions}
      </span>
      <span role="cell" className="hidden min-w-0 items-center gap-2 lg:flex">
        {asset.uploadedBy === null ? (
          <span className="text-xs text-subtle">{t("unknown")}</span>
        ) : (
          <>
            <AssetUploaderAvatar
              fullName={asset.uploadedBy.fullName}
              photoUrl={asset.uploadedBy.photoUrl}
              className="size-5"
            />
            <span
              className="truncate text-xs"
              title={asset.uploadedBy.fullName}
            >
              {asset.uploadedBy.fullName}
            </span>
          </>
        )}
      </span>
      <span
        role="cell"
        title={uploaded.title}
        className="hidden truncate text-xs text-subtle md:block"
      >
        {uploaded.label}
      </span>
      <span role="cell">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("moreActions", { name: asset.name })}
              className="text-subtle hover:text-text"
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem className="text-xs" onSelect={handleViewDetails}>
              {t("viewDetails")}
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="text-xs">
              <Link href={projectHref}>{t("openProject")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="text-xs">
              <a href={downloadHref} download={asset.name}>
                {t("download")}
              </a>
            </DropdownMenuItem>
            {onDelete !== null && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  className="text-xs"
                  onSelect={handleDelete}
                >
                  {t("deleteImage")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </div>
  );
}
