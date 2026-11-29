import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import type { IconCatalog } from "../../icon-catalogs/types";

interface CatalogChipsProps {
  catalogs: readonly IconCatalog[];
  activeCatalogId: string | null;
  onSelectAll: () => void;
  onSelectCatalog: (catalogId: string) => void;
}

interface ChipOption {
  readonly id: string | null;
  readonly label: string;
}

const NEXT_KEYS: ReadonlyMap<string, number> = new Map([
  ["ArrowRight", 1],
  ["ArrowDown", 1],
  ["ArrowLeft", -1],
  ["ArrowUp", -1],
]);

export function CatalogChips({
  catalogs,
  activeCatalogId,
  onSelectAll,
  onSelectCatalog,
}: CatalogChipsProps) {
  const options: readonly ChipOption[] = [
    { id: null, label: "All" },
    ...catalogs.map((catalog) => ({ id: catalog.id, label: catalog.name })),
  ];

  const select = (option: ChipOption) => {
    if (option.id === null) {
      onSelectAll();
      return;
    }
    onSelectCatalog(option.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = NEXT_KEYS.get(event.key);
    if (step === undefined) return;
    event.preventDefault();
    const current = options.findIndex(
      (option) => option.id === activeCatalogId,
    );
    const next = (current + step + options.length) % options.length;
    select(options[next]);
    const chip = event.currentTarget.querySelector<HTMLElement>(
      `[data-chip-index="${next}"]`,
    );
    chip?.focus();
    chip?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div
      role="radiogroup"
      aria-label="Catalog"
      onKeyDown={handleKeyDown}
      className="-mx-3 flex gap-1 overflow-x-auto px-3 [scrollbar-width:none]"
    >
      {options.map((option, index) => {
        const isActive = option.id === activeCatalogId;
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            data-chip-index={index}
            onClick={() => select(option)}
            className={cn(
              "h-6 shrink-0 rounded-full px-2 text-2xs font-medium outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-brand/60 motion-reduce:transition-none",
              isActive
                ? "bg-brand-soft text-brand"
                : "bg-field text-subtle hover:bg-field-hover hover:text-text",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
