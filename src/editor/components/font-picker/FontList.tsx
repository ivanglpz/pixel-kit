import type {
  FocusEvent,
  KeyboardEvent,
  ReactNode,
  RefObject,
  UIEvent,
} from "react";
import type { FontListRow } from "../../utils/font-rows";
import { FontRow, type FontApplyHandler } from "./FontRow";
import { useTranslations } from "next-intl";

interface FontListProps {
  containerRef: RefObject<HTMLDivElement | null>;
  rows: readonly FontListRow[];
  start: number;
  end: number;
  totalHeight: number;
  rowHeight: number;
  tabStopIndex: number | null;
  selectedFamily: string | null;
  emptyState: ReactNode | null;
  onScroll: (event: UIEvent<HTMLDivElement>) => void;
  onApply: FontApplyHandler;
  onFocusIndex: (index: number) => void;
  onLeave: () => void;
  onListKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

export function FontList({
  containerRef,
  rows,
  start,
  end,
  totalHeight,
  rowHeight,
  tabStopIndex,
  selectedFamily,
  emptyState,
  onScroll,
  onApply,
  onFocusIndex,
  onLeave,
  onListKeyDown,
}: FontListProps) {
  const t = useTranslations("editor.fonts");
  const visibleRows = rows
    .slice(start, end)
    .map((row, offset) => ({ row, rowIndex: start + offset }));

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
      {emptyState === null ? (
        <div
          role="listbox"
          aria-label={t("title")}
          className="relative"
          style={{ height: totalHeight }}
        >
          {visibleRows.map(({ row, rowIndex }) => (
            <div
              key={row.key}
              className="absolute inset-x-0 top-0"
              style={{
                height: rowHeight,
                transform: `translateY(${rowIndex * rowHeight}px)`,
              }}
            >
              {row.kind === "header" ? (
                <div
                  role="presentation"
                  className="flex h-full items-end px-1.5 pb-1 text-2xs font-medium text-faint"
                >
                  {t(`sections.${row.section}`)}
                </div>
              ) : (
                <FontRow
                  family={row.family}
                  entry={row.entry}
                  index={rowIndex}
                  isTabStop={rowIndex === tabStopIndex}
                  isSelected={row.family === selectedFamily}
                  onApply={onApply}
                  onFocusIndex={onFocusIndex}
                  onListKeyDown={onListKeyDown}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        emptyState
      )}
    </div>
  );
}
