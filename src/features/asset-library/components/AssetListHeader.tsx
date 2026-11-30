import { cn } from "@/lib/utils";
import type { AssetSort } from "@/domain/assets";
import { ASSET_ROW_GRID_CLASS } from "./AssetRow";
import { useTranslations } from "next-intl";

interface AssetListHeaderProps {
  readonly sort: AssetSort;
  readonly onSortChange: (sort: AssetSort) => unknown;
}

interface SortHeaderProps {
  readonly label: string;
  readonly value: AssetSort;
  readonly sort: AssetSort;
  readonly direction: "ascending" | "descending";
  readonly className: string;
  readonly onSortChange: (sort: AssetSort) => unknown;
}

function SortHeader({
  label,
  value,
  sort,
  direction,
  className,
  onSortChange,
}: SortHeaderProps) {
  const isActive = sort === value;

  const handleClick = () => onSortChange(value);

  return (
    <span
      role="columnheader"
      aria-sort={isActive ? direction : "none"}
      className={className}
    >
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "rounded-sm outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-brand/60",
          isActive && "text-text",
        )}
      >
        {label}
      </button>
    </span>
  );
}

export function AssetListHeader({ sort, onSortChange }: AssetListHeaderProps) {
  const t = useTranslations("assets.columns");
  return (
    <div
      role="row"
      className={`${ASSET_ROW_GRID_CLASS} h-8 border-b border-edge px-3 text-2xs text-subtle`}
    >
      <span role="columnheader">
        <span className="sr-only">{t("select")}</span>
      </span>
      <SortHeader
        label={t("name")}
        value="name"
        sort={sort}
        direction="ascending"
        className=""
        onSortChange={onSortChange}
      />
      <span role="columnheader" className="hidden md:block">
        {t("project")}
      </span>
      <SortHeader
        label={t("size")}
        value="largest"
        sort={sort}
        direction="descending"
        className="hidden lg:block"
        onSortChange={onSortChange}
      />
      <span role="columnheader" className="hidden lg:block">
        {t("dimensions")}
      </span>
      <span role="columnheader" className="hidden lg:block">
        {t("uploadedBy")}
      </span>
      <SortHeader
        label={t("uploaded")}
        value="newest"
        sort={sort}
        direction="descending"
        className="hidden md:block"
        onSortChange={onSortChange}
      />
      <span role="columnheader">
        <span className="sr-only">{t("actions")}</span>
      </span>
    </div>
  );
}
