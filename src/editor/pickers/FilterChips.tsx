import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

export interface FilterChipOption<Id extends string> {
  readonly id: Id | null;
  readonly label: string;
}

interface FilterChipsProps<Id extends string> {
  readonly "aria-label": string;
  readonly options: readonly FilterChipOption<Id>[];
  readonly activeId: Id | null;
  readonly onSelect: (id: Id | null) => void;
}

const NEXT_KEYS: ReadonlyMap<string, number> = new Map([
  ["ArrowRight", 1],
  ["ArrowDown", 1],
  ["ArrowLeft", -1],
  ["ArrowUp", -1],
]);

function focusChip(container: HTMLElement, index: number) {
  const chip = container.querySelector<HTMLElement>(
    `[data-chip-index="${index}"]`,
  );
  chip?.focus();
  chip?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

interface FilterChipProps<Id extends string> {
  readonly option: FilterChipOption<Id>;
  readonly index: number;
  readonly isActive: boolean;
  readonly onSelect: (id: Id | null) => void;
}

function FilterChip<Id extends string>({
  option,
  index,
  isActive,
  onSelect,
}: FilterChipProps<Id>) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isActive}
      tabIndex={isActive ? 0 : -1}
      data-chip-index={index}
      onClick={() => onSelect(option.id)}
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
}

export function FilterChips<Id extends string>({
  "aria-label": ariaLabel,
  options,
  activeId,
  onSelect,
}: FilterChipsProps<Id>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = NEXT_KEYS.get(event.key);
    if (step === undefined || options.length === 0) return;
    event.preventDefault();
    const current = options.findIndex((option) => option.id === activeId);
    const next = (current + step + options.length) % options.length;
    const nextOption = options[next];
    if (nextOption === undefined) return;
    onSelect(nextOption.id);
    focusChip(event.currentTarget, next);
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className="-mx-3 flex gap-1 overflow-x-auto px-3 [scrollbar-width:none]"
    >
      {options.map((option, index) => (
        <FilterChip
          key={option.label}
          option={option}
          index={index}
          isActive={option.id === activeId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
