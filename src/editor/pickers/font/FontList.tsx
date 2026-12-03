import type {
  FocusEvent,
  KeyboardEvent,
  ReactNode,
  RefObject,
  UIEvent,
} from "react";
import type { FontListRow } from "./font-rows";
import { FontRow, type FontApplyHandler } from "./FontRow";
import { useTranslations } from "next-intl";

export interface FontListProps {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly rows: readonly FontListRow[];
  readonly start: number;
  readonly end: number;
  readonly totalHeight: number;
  readonly rowHeight: number;
  readonly tabStopIndex: number | null;
  readonly selectedFamily: string | null;
  readonly emptyState: ReactNode | null;
  readonly onScroll: (event: UIEvent<HTMLDivElement>) => void;
  readonly onApply: FontApplyHandler;
  readonly onFocusIndex: (index: number) => void;
  readonly onLeave: () => void;
  readonly onListKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

type ItemShared = Pick<
  FontListProps,
  | "rowHeight"
  | "tabStopIndex"
  | "selectedFamily"
  | "onApply"
  | "onFocusIndex"
  | "onListKeyDown"
>;

type ListboxProps = ItemShared &
  Pick<FontListProps, "rows" | "start" | "end" | "totalHeight">;

type HeaderSection = Extract<FontListRow, { kind: "header" }>["section"];

function FontSectionHeader({ section }: { readonly section: HeaderSection }) {
  const t = useTranslations("editor.fonts");

  return (
    <div
      role="presentation"
      className="flex h-full items-end px-1.5 pb-1 text-2xs font-medium text-faint"
    >
      {t(`sections.${section}`)}
    </div>
  );
}

interface FontListItemProps extends ItemShared {
  readonly row: FontListRow;
  readonly rowIndex: number;
}

function FontListItem({
  row,
  rowIndex,
  rowHeight,
  tabStopIndex,
  selectedFamily,
  ...handlers
}: FontListItemProps) {
  return (
    <div
      className="absolute inset-x-0 top-0"
      style={{
        height: rowHeight,
        transform: `translateY(${rowIndex * rowHeight}px)`,
      }}
    >
      {row.kind === "header" ? (
        <FontSectionHeader section={row.section} />
      ) : (
        <FontRow
          family={row.family}
          entry={row.entry}
          index={rowIndex}
          isTabStop={rowIndex === tabStopIndex}
          isSelected={row.family === selectedFamily}
          {...handlers}
        />
      )}
    </div>
  );
}

function FontListbox({
  rows,
  start,
  end,
  totalHeight,
  ...itemProps
}: ListboxProps) {
  const t = useTranslations("editor.fonts");
  const visibleRows = rows
    .slice(start, end)
    .map((row, offset) => ({ row, rowIndex: start + offset }));

  return (
    <div
      role="listbox"
      aria-label={t("title")}
      className="relative"
      style={{ height: totalHeight }}
    >
      {visibleRows.map(({ row, rowIndex }) => (
        <FontListItem
          key={row.key}
          row={row}
          rowIndex={rowIndex}
          {...itemProps}
        />
      ))}
    </div>
  );
}

export function FontList({
  containerRef,
  emptyState,
  onScroll,
  onLeave,
  ...listbox
}: FontListProps) {
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
  };

  return (
    <div
      ref={containerRef}
      onScroll={onScroll}
      onBlur={handleBlur}
      className="relative min-h-0 flex-1 overflow-y-auto px-1.5"
    >
      {emptyState === null ? <FontListbox {...listbox} /> : emptyState}
    </div>
  );
}
