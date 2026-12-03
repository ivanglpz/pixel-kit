import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

export const ALL_FILTER_VALUE = "all";

export interface AssetFilterOption {
  readonly value: string;
  readonly label: string;
  readonly count: number | null;
  readonly icon: ReactNode;
}

interface AssetFilterMenuProps {
  readonly label: string;
  readonly value: string;
  readonly options: readonly AssetFilterOption[];
  readonly isDisabled: boolean;
  readonly onChange: (value: string) => void;
}

function AssetFilterOptionItem({
  option,
}: {
  readonly option: AssetFilterOption;
}) {
  return (
    <DropdownMenuRadioItem value={option.value} className="gap-2 text-xs">
      {option.icon}
      <span className="min-w-0 flex-1 truncate" title={option.label}>
        {option.label}
      </span>
      {option.count !== null && (
        <span className="text-faint tabular-nums">{option.count}</span>
      )}
    </DropdownMenuRadioItem>
  );
}

interface AssetFilterTriggerProps {
  readonly label: string;
  readonly valueLabel: string;
  readonly isActive: boolean;
  readonly isDisabled: boolean;
}

function AssetFilterTrigger({
  label,
  valueLabel,
  isActive,
  isDisabled,
}: AssetFilterTriggerProps) {
  return (
    <DropdownMenuTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isDisabled}
        title={`${label}: ${valueLabel}`}
        className={cn(
          "max-w-48 gap-1 text-xs",
          isActive && "bg-field text-text",
        )}
      >
        <span className="truncate">
          <span className="text-subtle">{label}:</span> {valueLabel}
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
      </Button>
    </DropdownMenuTrigger>
  );
}

export function AssetFilterMenu({
  label,
  value,
  options,
  isDisabled,
  onChange,
}: AssetFilterMenuProps) {
  const t = useTranslations("assets.toolbar");
  const selected = options.find((option) => option.value === value);
  const valueLabel = selected === undefined ? t("all") : selected.label;
  const isActive = value !== ALL_FILTER_VALUE;

  return (
    <DropdownMenu>
      <AssetFilterTrigger
        label={label}
        valueLabel={valueLabel}
        isActive={isActive}
        isDisabled={isDisabled}
      />
      <DropdownMenuContent align="start" className="w-56">
        <div className="max-h-72 overflow-y-auto">
          <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
            {options.map((option) => (
              <AssetFilterOptionItem key={option.value} option={option} />
            ))}
          </DropdownMenuRadioGroup>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
