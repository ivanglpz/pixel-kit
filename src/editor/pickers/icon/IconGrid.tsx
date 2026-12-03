import type { DeepReadonly } from "@/domain/readonly";
import type { FocusEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { IconSetState } from "./useIconSets";
import type { useVirtualGrid } from "@/editor/hooks/list/useVirtualGrid";
import type { ParsedIconName } from "@/editor/icon-catalogs/icon-name";
import { findCatalog } from "@/editor/icon-catalogs/catalog-lookup";
import type {
  IconCatalogGroup,
  PreviewTheme,
} from "@/editor/icon-catalogs/types";
import {
  itemKey,
  type PickerItem,
  type PickerRow,
} from "@/editor/hooks/list/virtual-grid";
import { IconCell, type IconInsertHandler } from "./IconCell";
import { RecentIcons } from "./RecentIcons";
import { useTranslations } from "next-intl";

type VirtualGrid = DeepReadonly<ReturnType<typeof useVirtualGrid>>;
type HeaderRow = Extract<PickerRow, { kind: "header" }>;
type CellsRow = Extract<PickerRow, { kind: "cells" }>;

interface IconGridProps {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly grid: VirtualGrid;
  readonly sets: ReadonlyMap<string, IconSetState>;
  readonly group: IconCatalogGroup;
  readonly theme: PreviewTheme;
  readonly tabStopIndex: number;
  readonly selectedIcon: ParsedIconName | null;
  readonly status: ReactNode | null;
  readonly attribution: ReactNode | null;
  readonly onInsert: IconInsertHandler;
  readonly onClose: () => void;
  readonly onFocusIndex: (index: number) => void;
  readonly onHover: (item: PickerItem | null) => void;
  readonly onGridKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
  readonly onSeeAll: (catalogId: string) => void;
  readonly onLeave: () => void;
}

function catalogName(catalogId: string): string {
  const catalog = findCatalog(catalogId);
  return catalog === null ? catalogId : catalog.name;
}

function GroupHeader({ row }: { readonly row: HeaderRow }) {
  const t = useTranslations("editor.icons");
  if (row.groupKind === "recent") return <RecentIcons />;
  return (
    <div role="row" className="flex h-8 items-center">
      <span role="rowheader" className="text-2xs font-medium text-subtle">
        {t("groupHeader", {
          catalog: catalogName(row.groupId),
          total: row.total,
        })}
      </span>
    </div>
  );
}

function visibleStickyHeader(grid: VirtualGrid): HeaderRow | null {
  if (grid.stickyRow === null) return null;
  const row = grid.rows[grid.stickyRow];
  const top = grid.offsets[grid.stickyRow];
  if (row === undefined || top === undefined || row.kind !== "header") {
    return null;
  }
  return grid.scrollTop > top ? row : null;
}

function isSelectedItem(
  item: PickerItem,
  selected: ParsedIconName | null,
): boolean {
  return (
    selected !== null &&
    selected.catalogId === item.catalogId &&
    selected.name === item.name
  );
}

export function IconGrid({
  containerRef,
  grid,
  sets,
  group,
  theme,
  tabStopIndex,
  selectedIcon,
  status,
  attribution,
  onInsert,
  onClose,
  onFocusIndex,
  onHover,
  onGridKeyDown,
  onSeeAll,
  onLeave,
}: IconGridProps) {
  const t = useTranslations("editor.icons");
  const skeletonClass = cn(
    "shrink-0 animate-pulse rounded-md bg-field motion-reduce:animate-none",
    group === "logos" ? "h-18 w-20" : "size-9",
  );
  const stickyHeader = visibleStickyHeader(grid);
  const visibleRows = grid.rows
    .slice(grid.start, grid.end)
    .flatMap((row, offset) => {
      const rowIndex = grid.start + offset;
      const top = grid.offsets[rowIndex];
      const bottom = grid.offsets[rowIndex + 1];
      if (top === undefined || bottom === undefined) return [];
      return [{ row, rowIndex, top, height: bottom - top }];
    });

  const renderCells = (row: CellsRow, rowIndex: number) => {
    const previous = grid.rows[rowIndex - 1];
    const isFirstRow = previous?.kind === "header";
    const groupState = sets.get(row.groupId);
    if (groupState !== undefined && groupState.kind === "error") {
      if (!isFirstRow) return null;
      return (
        <div className="flex h-full items-center gap-2 text-2xs text-subtle">
          {t("setError", { group, catalog: catalogName(row.groupId) })}
          <Button variant="outline" size="sm" onClick={groupState.retry}>
            {t("retry")}
          </Button>
        </div>
      );
    }
    return row.items.map((item, offset) => {
      const index = row.firstIndex + offset;
      const state = sets.get(item.catalogId);
      if (state === undefined || state.kind !== "ready") {
        return (
          <div
            key={itemKey(item)}
            role="gridcell"
            aria-hidden
            className={skeletonClass}
          />
        );
      }
      return (
        <IconCell
          key={itemKey(item)}
          item={item}
          index={index}
          set={state.set}
          catalogName={catalogName(item.catalogId)}
          group={group}
          theme={theme}
          isTabStop={index === tabStopIndex}
          isSelected={isSelectedItem(item, selectedIcon)}
          onInsert={onInsert}
          onClose={onClose}
          onFocusIndex={onFocusIndex}
          onHover={onHover}
          onGridKeyDown={onGridKeyDown}
        />
      );
    });
  };

  const renderRow = (row: PickerRow, rowIndex: number) => {
    if (row.kind === "header") return <GroupHeader row={row} />;
    if (row.kind === "see-all") {
      return (
        <div role="row" className="flex h-6 items-center">
          <button
            type="button"
            onClick={() => onSeeAll(row.groupId)}
            className="rounded-sm text-2xs font-medium text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            {t("seeAll", { total: row.total })}
          </button>
        </div>
      );
    }
    return (
      <div role="row" className="flex gap-1">
        {renderCells(row, rowIndex)}
      </div>
    );
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
  };

  return (
    <div
      ref={containerRef}
      onScroll={grid.handleScroll}
      onBlur={handleBlur}
      onMouseLeave={() => onHover(null)}
      className="relative min-h-0 flex-1 overflow-y-auto px-3"
    >
      {status === null ? (
        <>
          {stickyHeader === null ? null : (
            <div className="sticky top-0 z-10 -mb-8 bg-panel">
              <GroupHeader row={stickyHeader} />
            </div>
          )}
          <div
            role="grid"
            aria-label={t("grid")}
            className="relative"
            style={{ height: grid.totalHeight }}
          >
            {visibleRows.map(({ row, rowIndex, top, height }) => (
              <div
                key={rowIndex}
                className="absolute inset-x-0"
                style={{ top, height }}
              >
                {renderRow(row, rowIndex)}
              </div>
            ))}
          </div>
          {attribution}
        </>
      ) : (
        status
      )}
    </div>
  );
}
