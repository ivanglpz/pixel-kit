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
import { formatAssetType, isRangeSelection } from "@/features/assets";
import type { AssetSummary } from "@/domain/assets";
import { formatBytes } from "@/utils/format-bytes";
import { buildProjectHref } from "@/config/routes";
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

interface AssetRowSelectProps {
  readonly asset: AssetRowItem;
  readonly isSelected: boolean;
  readonly onToggle: (assetId: string) => void;
  readonly onSelectRange: (assetId: string) => void;
}

function AssetRowSelect({
  asset,
  isSelected,
  onToggle,
  onSelectRange,
}: AssetRowSelectProps) {
  const t = useTranslations("assets.item");

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isRangeSelection(event.nativeEvent)) {
      onSelectRange(asset._id);
      return;
    }
    onToggle(asset._id);
  };

  return (
    <input
      type="checkbox"
      aria-label={t("select", { name: asset.name })}
      checked={isSelected}
      onChange={handleChange}
      className="size-4 accent-brand"
    />
  );
}

interface AssetRowNameProps {
  readonly asset: AssetRowItem;
  readonly onClick: (event: ReactMouseEvent<HTMLButtonElement>) => unknown;
}

function AssetRowName({ asset, onClick }: AssetRowNameProps) {
  const t = useTranslations("assets.item");
  return (
    <button
      type="button"
      aria-label={t("open", { name: asset.name })}
      onClick={onClick}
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
  );
}

function AssetRowUploader({
  uploadedBy,
}: {
  readonly uploadedBy: AssetRowItem["uploadedBy"];
}) {
  const t = useTranslations("assets.item");
  if (uploadedBy === null) {
    return <span className="text-xs text-subtle">{t("unknown")}</span>;
  }
  return (
    <>
      <AssetUploaderAvatar
        fullName={uploadedBy.fullName}
        photoUrl={uploadedBy.photoUrl}
        className="size-5"
      />
      <span className="truncate text-xs" title={uploadedBy.fullName}>
        {uploadedBy.fullName}
      </span>
    </>
  );
}

interface AssetRowActionsProps {
  readonly asset: AssetRowItem;
  readonly downloadHref: string;
  readonly onOpen: (assetId: string) => unknown;
  readonly onDelete: ((assetId: string) => void) | null;
}

function AssetRowDeleteItem({ onSelect }: { readonly onSelect: () => void }) {
  const t = useTranslations("assets.item");
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        className="text-xs"
        onSelect={onSelect}
      >
        {t("deleteImage")}
      </DropdownMenuItem>
    </>
  );
}

function AssetRowMenuContent({
  asset,
  downloadHref,
  onOpen,
  onDelete,
}: AssetRowActionsProps) {
  const t = useTranslations("assets.item");

  const handleViewDetails = () => onOpen(asset._id);
  const handleDelete = () => {
    if (onDelete !== null) onDelete(asset._id);
  };

  return (
    <DropdownMenuContent align="end" className="w-44">
      <DropdownMenuItem className="text-xs" onSelect={handleViewDetails}>
        {t("viewDetails")}
      </DropdownMenuItem>
      <DropdownMenuItem asChild className="text-xs">
        <Link href={buildProjectHref(asset.project._id)}>
          {t("openProject")}
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild className="text-xs">
        <a href={downloadHref} download={asset.name}>
          {t("download")}
        </a>
      </DropdownMenuItem>
      {onDelete !== null && <AssetRowDeleteItem onSelect={handleDelete} />}
    </DropdownMenuContent>
  );
}

function AssetRowActions(props: AssetRowActionsProps) {
  const t = useTranslations("assets.item");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("moreActions", { name: props.asset.name })}
          className="text-subtle hover:text-text"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <AssetRowMenuContent {...props} />
    </DropdownMenu>
  );
}

function AssetRowLead({
  asset,
  isSelected,
  isSelectionMode,
  canSelect,
  onOpen,
  onToggle,
  onSelectRange,
}: AssetRowProps) {
  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (canSelect && event.shiftKey) return onSelectRange(asset._id);
    if (canSelect && isSelectionMode) return onToggle(asset._id);
    return onOpen(asset._id);
  };

  return (
    <>
      <span role="cell" className="flex items-center">
        {canSelect && (
          <AssetRowSelect
            asset={asset}
            isSelected={isSelected}
            onToggle={onToggle}
            onSelectRange={onSelectRange}
          />
        )}
      </span>
      <span role="cell" className="min-w-0">
        <AssetRowName asset={asset} onClick={handleClick} />
      </span>
    </>
  );
}

function AssetRowMetaCells({ asset }: { readonly asset: AssetRowItem }) {
  const dimensions = `${asset.width} × ${asset.height}`;

  return (
    <>
      <span role="cell" className="hidden min-w-0 md:block">
        <Link
          href={buildProjectHref(asset.project._id)}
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
    </>
  );
}

function AssetRowDetailCells({
  asset,
  now,
}: {
  readonly asset: AssetRowItem;
  readonly now: Date;
}) {
  const { formatPastDate } = usePastDateFormat();

  const uploaded = formatPastDate(asset.createdAt, now);

  return (
    <>
      <AssetRowMetaCells asset={asset} />
      <span role="cell" className="hidden min-w-0 items-center gap-2 lg:flex">
        <AssetRowUploader uploadedBy={asset.uploadedBy} />
      </span>
      <span
        role="cell"
        title={uploaded.title}
        className="hidden truncate text-xs text-subtle md:block"
      >
        {uploaded.label}
      </span>
    </>
  );
}

function resolveRowClassName(isSelected: boolean): string {
  return cn(
    ASSET_ROW_GRID_CLASS,
    "h-14 border-b border-edge px-3 transition-colors hover:bg-field-hover motion-reduce:transition-none",
    isSelected && "bg-selected",
  );
}

export function AssetRow(props: AssetRowProps) {
  const { asset, now, isSelected, downloadHref, onOpen, onDelete } = props;

  return (
    <div role="row" className={resolveRowClassName(isSelected)}>
      <AssetRowLead {...props} />
      <AssetRowDetailCells asset={asset} now={now} />
      <span role="cell">
        <AssetRowActions
          asset={asset}
          downloadHref={downloadHref}
          onOpen={onOpen}
          onDelete={onDelete}
        />
      </span>
    </div>
  );
}
