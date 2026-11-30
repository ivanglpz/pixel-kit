/* eslint-disable @next/next/no-img-element -- asset thumbnails come from the storage provider, a host next.config does not allow-list for next/image */
import { cn } from "@/lib/utils";
import { isRangeSelection } from "@/features/assets";
import type { AssetSummary } from "@/domain/assets";
import { formatBytes } from "@/utils/format-bytes";
import type { ChangeEvent, MouseEvent as ReactMouseEvent } from "react";
import { useTranslations } from "next-intl";

export const ASSET_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4";

export type AssetCardItem = Pick<
  AssetSummary,
  "_id" | "name" | "thumbnailUrl" | "sizeBytes" | "project"
>;

interface AssetCardProps {
  readonly asset: AssetCardItem;
  readonly isSelected: boolean;
  readonly isSelectionMode: boolean;
  readonly canSelect: boolean;
  readonly onOpen: (assetId: string) => unknown;
  readonly onToggle: (assetId: string) => void;
  readonly onSelectRange: (assetId: string) => void;
}

export function AssetCard({
  asset,
  isSelected,
  isSelectionMode,
  canSelect,
  onOpen,
  onToggle,
  onSelectRange,
}: AssetCardProps) {
  const t = useTranslations("assets.item");
  const meta = `${asset.project.name} · ${formatBytes(asset.sizeBytes)}`;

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

  return (
    <div className="group relative flex min-w-0 flex-col gap-1.5">
      <button
        type="button"
        aria-label={t("open", { name: asset.name })}
        onClick={handleClick}
        className={cn(
          "relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-edge bg-field outline-none transition-colors duration-100 group-hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
          isSelected && "bg-selected ring-2 ring-brand",
        )}
      >
        <img
          src={asset.thumbnailUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-contain p-2"
        />
      </button>
      {canSelect && (
        <input
          type="checkbox"
          aria-label={t("select", { name: asset.name })}
          checked={isSelected}
          onChange={handleCheckboxChange}
          className={cn(
            "absolute top-2 left-2 size-4 accent-brand opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100",
            (isSelectionMode || isSelected) && "opacity-100",
          )}
        />
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-xs font-medium" title={asset.name}>
          {asset.name}
        </span>
        <span className="truncate text-2xs text-subtle" title={meta}>
          {meta}
        </span>
      </div>
    </div>
  );
}
