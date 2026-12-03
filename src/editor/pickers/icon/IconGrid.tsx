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

interface CellHandlers {
  readonly onInsert: IconInsertHandler;
  readonly onClose: () => void;
  readonly onFocusIndex: (index: number) => void;
  readonly onHover: (item: PickerItem | null) => void;
  readonly onGridKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

interface RowShared extends CellHandlers {
  readonly sets: ReadonlyMap<string, IconSetState>;
  readonly group: IconCatalogGroup;
  readonly theme: PreviewTheme;
  readonly tabStopIndex: number;
  readonly selectedIcon: ParsedIconName | null;
  readonly onSeeAll: (catalogId: string) => void;
}

export interface IconGridProps extends RowShared {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly grid: VirtualGrid;
  readonly status: ReactNode | null;
  readonly attribution: ReactNode | null;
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

interface SetErrorProps {
  readonly group: IconCatalogGroup;
  readonly groupId: string;
  readonly onRetry: () => void;
}

function SetError({ group, groupId, onRetry }: SetErrorProps) {
  const t = useTranslations("editor.icons");

  return (
    <div className="flex h-full items-center gap-2 text-2xs text-subtle">
      {t("setError", { group, catalog: catalogName(groupId) })}
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t("retry")}
      </Button>
    </div>
  );
}

function SkeletonCell({ group }: { readonly group: IconCatalogGroup }) {
  return (
    <div
      role="gridcell"
      aria-hidden
      className={cn(
        "shrink-0 animate-pulse rounded-md bg-field motion-reduce:animate-none",
        group === "logos" ? "h-18 w-20" : "size-9",
      )}
    />
  );
}

interface GridCellProps extends CellHandlers {
  readonly item: PickerItem;
  readonly index: number;
  readonly state: IconSetState | undefined;
  readonly group: IconCatalogGroup;
  readonly theme: PreviewTheme;
  readonly tabStopIndex: number;
  readonly selectedIcon: ParsedIconName | null;
}

function GridCell({
  item,
  index,
  state,
  group,
  tabStopIndex,
  selectedIcon,
  ...cell
}: GridCellProps) {
  if (state === undefined || state.kind !== "ready") {
    return <SkeletonCell group={group} />;
  }

  return (
    <IconCell
      item={item}
      index={index}
      set={state.set}
      catalogName={catalogName(item.catalogId)}
      group={group}
      isTabStop={index === tabStopIndex}
      isSelected={isSelectedItem(item, selectedIcon)}
      {...cell}
    />
  );
}

interface CellsRowViewProps extends Omit<RowShared, "onSeeAll"> {
  readonly row: CellsRow;
  readonly isFirstRow: boolean;
}

function CellsRowView({ row, isFirstRow, sets, ...cells }: CellsRowViewProps) {
  const groupState = sets.get(row.groupId);
  if (groupState !== undefined && groupState.kind === "error") {
    if (!isFirstRow) return null;
    return (
      <SetError
        group={cells.group}
        groupId={row.groupId}
        onRetry={groupState.retry}
      />
    );
  }

  return (
    <>
      {row.items.map((item, offset) => (
        <GridCell
          key={itemKey(item)}
          item={item}
          index={row.firstIndex + offset}
          state={sets.get(item.catalogId)}
          {...cells}
        />
      ))}
    </>
  );
}

function SeeAllRow({
  row,
  onSeeAll,
}: {
  readonly row: Extract<PickerRow, { kind: "see-all" }>;
  readonly onSeeAll: (catalogId: string) => void;
}) {
  const t = useTranslations("editor.icons");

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

interface GridRowProps extends RowShared {
  readonly row: PickerRow;
  readonly isFirstRow: boolean;
}

function GridRow({ row, onSeeAll, ...cells }: GridRowProps) {
  if (row.kind === "header") return <GroupHeader row={row} />;
  if (row.kind === "see-all")
    return <SeeAllRow row={row} onSeeAll={onSeeAll} />;

  return (
    <div role="row" className="flex gap-1">
      <CellsRowView row={row} {...cells} />
    </div>
  );
}

interface GridBodyProps extends RowShared {
  readonly grid: VirtualGrid;
  readonly attribution: ReactNode | null;
}

function visibleRowsOf(grid: VirtualGrid) {
  return grid.rows.slice(grid.start, grid.end).flatMap((row, offset) => {
    const rowIndex = grid.start + offset;
    const top = grid.offsets[rowIndex];
    const bottom = grid.offsets[rowIndex + 1];
    if (top === undefined || bottom === undefined) return [];
    return [{ row, rowIndex, top, height: bottom - top }];
  });
}

function GridBody({ grid, attribution, ...rowProps }: GridBodyProps) {
  const t = useTranslations("editor.icons");
  const stickyHeader = visibleStickyHeader(grid);

  return (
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
        {visibleRowsOf(grid).map(({ row, rowIndex, top, height }) => (
          <div
            key={rowIndex}
            className="absolute inset-x-0"
            style={{ top, height }}
          >
            <GridRow
              row={row}
              isFirstRow={grid.rows[rowIndex - 1]?.kind === "header"}
              {...rowProps}
            />
          </div>
        ))}
      </div>
      {attribution}
    </>
  );
}

export function IconGrid({
  containerRef,
  grid,
  status,
  attribution,
  onLeave,
  ...rowProps
}: IconGridProps) {
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onLeave();
  };

  return (
    <div
      ref={containerRef}
      onScroll={grid.handleScroll}
      onBlur={handleBlur}
      onMouseLeave={() => rowProps.onHover(null)}
      className="relative min-h-0 flex-1 overflow-y-auto px-3"
    >
      {status === null ? (
        <GridBody grid={grid} attribution={attribution} {...rowProps} />
      ) : (
        status
      )}
    </div>
  );
}
