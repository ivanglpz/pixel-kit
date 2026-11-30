import { Button } from "@/components/ui/button";
import { Check, Minus } from "lucide-react";
import { useTranslations } from "next-intl";

interface AssetsSelectionBarProps {
  readonly selectedCount: number;
  readonly loadedCount: number;
  readonly onSelectAll: () => void;
  readonly onClear: () => void;
  readonly onDelete: () => void;
}

export function AssetsSelectionBar({
  selectedCount,
  loadedCount,
  onSelectAll,
  onClear,
  onDelete,
}: AssetsSelectionBarProps) {
  const t = useTranslations("assets.selection");
  const isAllSelected = selectedCount === loadedCount;

  const handleCheckboxClick = () => {
    if (isAllSelected) {
      onClear();
      return;
    }
    onSelectAll();
  };

  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={isAllSelected ? true : "mixed"}
        aria-label={t("selectAllAssets")}
        onClick={handleCheckboxClick}
        className="flex size-4 items-center justify-center rounded-sm bg-brand text-on-brand outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {isAllSelected ? (
          <Check aria-hidden="true" className="size-3" />
        ) : (
          <Minus aria-hidden="true" className="size-3" />
        )}
      </button>
      <span
        role="status"
        className="text-xs font-medium tabular-nums"
        aria-live="polite"
      >
        {t("selected", { count: selectedCount })}
      </span>
      {!isAllSelected && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs"
          onClick={onSelectAll}
        >
          {t("selectAll", { count: loadedCount })}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs"
        aria-keyshortcuts="Escape"
        onClick={onClear}
      >
        {t("clear")}
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        className="ml-auto text-xs"
        onClick={onDelete}
      >
        {t("delete", { count: selectedCount })}
      </Button>
    </div>
  );
}
