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

function SrOnlyHeader({ label }: { readonly label: string }) {
  return (
    <span role="columnheader">
      <span className="sr-only">{label}</span>
    </span>
  );
}

function StaticHeader({
  label,
  className,
}: {
  readonly label: string;
  readonly className: string;
}) {
  return (
    <span role="columnheader" className={className}>
      {label}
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
      <SrOnlyHeader label={t("select")} />
      <SortHeader
        label={t("name")}
        value="name"
        sort={sort}
        direction="ascending"
        className=""
        onSortChange={onSortChange}
      />
      <StaticHeader label={t("project")} className="hidden md:block" />
      <SortHeader
        label={t("size")}
        value="largest"
        sort={sort}
        direction="descending"
        className="hidden lg:block"
        onSortChange={onSortChange}
      />
      <StaticHeader label={t("dimensions")} className="hidden lg:block" />
      <StaticHeader label={t("uploadedBy")} className="hidden lg:block" />
      <SortHeader
        label={t("uploaded")}
        value="newest"
        sort={sort}
        direction="descending"
        className="hidden md:block"
        onSortChange={onSortChange}
      />
      <SrOnlyHeader label={t("actions")} />
    </div>
  );
}
