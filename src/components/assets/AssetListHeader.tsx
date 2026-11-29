import { cn } from "@/lib/utils";
import type { AssetSort } from "@/utils/assets";
import { ASSET_ROW_GRID_CLASS } from "./AssetRow";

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
  return (
    <div
      role="row"
      className={`${ASSET_ROW_GRID_CLASS} h-8 border-b border-edge px-3 text-2xs text-subtle`}
    >
      <span role="columnheader">
        <span className="sr-only">Select</span>
      </span>
      <SortHeader
        label="Name"
        value="name"
        sort={sort}
        direction="ascending"
        className=""
        onSortChange={onSortChange}
      />
      <span role="columnheader" className="hidden md:block">
        Project
      </span>
      <SortHeader
        label="Size"
        value="largest"
        sort={sort}
        direction="descending"
        className="hidden lg:block"
        onSortChange={onSortChange}
      />
      <span role="columnheader" className="hidden lg:block">
        Dimensions
      </span>
      <span role="columnheader" className="hidden lg:block">
        Uploaded by
      </span>
      <SortHeader
        label="Uploaded"
        value="newest"
        sort={sort}
        direction="descending"
        className="hidden md:block"
        onSortChange={onSortChange}
      />
      <span role="columnheader">
        <span className="sr-only">Actions</span>
      </span>
    </div>
  );
}
