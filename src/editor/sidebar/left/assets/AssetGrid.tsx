import { cn } from "@/lib/utils";
import type { AssetSummary } from "@/domain/assets";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

const SKELETON_TILES = Array.from({ length: 6 }, (_, index) => index);

const GRID_COLUMNS = {
  two: "grid-cols-2",
  four: "grid-cols-4",
} as const;

export type AssetGridColumns = keyof typeof GRID_COLUMNS;

interface AssetGridProps {
  readonly assets: readonly AssetSummary[];
  readonly columns: AssetGridColumns;
  readonly renderTile: (asset: AssetSummary) => ReactNode;
}

export function AssetGrid({ assets, columns, renderTile }: AssetGridProps) {
  return (
    <ul className={cn("grid gap-2", GRID_COLUMNS[columns])}>
      {assets.map((asset) => (
        <li key={asset._id} className="min-w-0">
          {renderTile(asset)}
        </li>
      ))}
    </ul>
  );
}

export function AssetGridSkeleton({
  columns,
}: {
  readonly columns: AssetGridColumns;
}) {
  const t = useTranslations("editor.assets");
  return (
    <div role="status" className={cn("grid gap-2", GRID_COLUMNS[columns])}>
      <span className="sr-only">{t("loading")}</span>
      {SKELETON_TILES.map((tile) => (
        <div key={tile} aria-hidden="true" className="flex flex-col gap-1">
          <div className="aspect-square w-full animate-pulse rounded-md bg-field motion-reduce:animate-none" />
          <div className="h-2 w-2/3 animate-pulse rounded-sm bg-field motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}
