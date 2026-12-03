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

interface SelectAllCheckboxProps {
  readonly isAllSelected: boolean;
  readonly onSelectAll: () => void;
  readonly onClear: () => void;
}

function SelectAllCheckbox({
  isAllSelected,
  onSelectAll,
  onClear,
}: SelectAllCheckboxProps) {
  const t = useTranslations("assets.selection");

  const handleClick = () => {
    if (isAllSelected) {
      onClear();
      return;
    }
    onSelectAll();
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isAllSelected ? true : "mixed"}
      aria-label={t("selectAllAssets")}
      onClick={handleClick}
      className="flex size-4 items-center justify-center rounded-sm bg-brand text-on-brand outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
    >
      {isAllSelected ? (
        <Check aria-hidden="true" className="size-3" />
      ) : (
        <Minus aria-hidden="true" className="size-3" />
      )}
    </button>
  );
}

function SelectAllButton({
  loadedCount,
  onSelectAll,
}: {
  readonly loadedCount: number;
  readonly onSelectAll: () => void;
}) {
  const t = useTranslations("assets.selection");
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-xs"
      onClick={onSelectAll}
    >
      {t("selectAll", { count: loadedCount })}
    </Button>
  );
}

interface SelectionActionsProps {
  readonly selectedCount: number;
  readonly onClear: () => void;
  readonly onDelete: () => void;
}

function SelectionActions({
  selectedCount,
  onClear,
  onDelete,
}: SelectionActionsProps) {
  const t = useTranslations("assets.selection");
  return (
    <>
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
    </>
  );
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

  return (
    <div className="flex min-h-8 flex-wrap items-center gap-2">
      <SelectAllCheckbox
        isAllSelected={isAllSelected}
        onSelectAll={onSelectAll}
        onClear={onClear}
      />
      <span
        role="status"
        className="text-xs font-medium tabular-nums"
        aria-live="polite"
      >
        {t("selected", { count: selectedCount })}
      </span>
      {!isAllSelected && (
        <SelectAllButton loadedCount={loadedCount} onSelectAll={onSelectAll} />
      )}
      <SelectionActions
        selectedCount={selectedCount}
        onClear={onClear}
        onDelete={onDelete}
      />
    </div>
  );
}
