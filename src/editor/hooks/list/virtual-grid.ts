import type { IconVariant } from "@/editor/icon-catalogs/types";

export const GROUPED_MAX_ROWS = 2;
export const HEADER_ROW_HEIGHT = 32;
export const SEE_ALL_ROW_HEIGHT = 24;

export const PICKER_MODES = ["grouped", "single"] as const;
export type PickerMode = (typeof PICKER_MODES)[number];

export interface PickerItem {
  readonly catalogId: string;
  readonly name: string;
  readonly variant: IconVariant | null;
}

export interface PickerGroup {
  readonly id: string;
  readonly kind: "recent" | "catalog";
  readonly total: number;
  readonly items: readonly PickerItem[];
}

export type PickerRow =
  | {
      readonly kind: "header";
      readonly groupId: string;
      readonly groupKind: PickerGroup["kind"];
      readonly total: number;
    }
  | {
      readonly kind: "cells";
      readonly groupId: string;
      readonly items: readonly PickerItem[];
      readonly firstIndex: number;
    }
  | {
      readonly kind: "see-all";
      readonly groupId: string;
      readonly total: number;
    };

export interface RowWindow {
  readonly start: number;
  readonly end: number;
}

export const FOCUS_KEYS = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
] as const;
export type FocusKey = (typeof FOCUS_KEYS)[number];

export type FocusMove =
  | { readonly kind: "index"; readonly index: number }
  | { readonly kind: "exit-top" }
  | { readonly kind: "none" };

type CellsRow = Extract<PickerRow, { kind: "cells" }>;

export function itemKey(item: PickerItem): string {
  const variant = item.variant === null ? "theme" : item.variant;
  return `${item.catalogId}:${item.name}:${variant}`;
}

export function columnsFor(
  width: number,
  cellWidth: number,
  gap: number,
): number {
  return Math.max(1, Math.floor((width + gap) / (cellWidth + gap)));
}

function chunk<Item>(
  items: readonly Item[],
  size: number,
): readonly (readonly Item[])[] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );
}

function shownItems(
  group: PickerGroup,
  columns: number,
  mode: PickerMode,
): readonly PickerItem[] {
  if (group.kind === "recent" || mode === "single") return group.items;
  return group.items.slice(0, columns * GROUPED_MAX_ROWS);
}

function groupRows(
  group: PickerGroup,
  columns: number,
  mode: PickerMode,
  firstIndex: number,
): readonly PickerRow[] {
  const items = shownItems(group, columns, mode);
  const header: PickerRow = {
    kind: "header",
    groupId: group.id,
    groupKind: group.kind,
    total: group.total,
  };
  const cells = chunk(items, columns).map(
    (rowItems, rowIndex): PickerRow => ({
      kind: "cells",
      groupId: group.id,
      items: rowItems,
      firstIndex: firstIndex + rowIndex * columns,
    }),
  );
  const hasMore =
    group.kind === "catalog" &&
    mode === "grouped" &&
    group.total > items.length;
  const seeAll: readonly PickerRow[] = hasMore
    ? [{ kind: "see-all", groupId: group.id, total: group.total }]
    : [];
  return [header, ...cells, ...seeAll];
}

function cellCount(rows: readonly PickerRow[]): number {
  return rows.reduce(
    (count, row) => (row.kind === "cells" ? count + row.items.length : count),
    0,
  );
}

export function buildPickerRows(
  groups: readonly PickerGroup[],
  columns: number,
  mode: PickerMode,
): readonly PickerRow[] {
  return groups.reduce<readonly PickerRow[]>(
    (rows, group) => [
      ...rows,
      ...groupRows(group, columns, mode, cellCount(rows)),
    ],
    [],
  );
}

export function rowHeight(row: PickerRow, cellRowHeight: number): number {
  if (row.kind === "header") return HEADER_ROW_HEIGHT;
  if (row.kind === "see-all") return SEE_ALL_ROW_HEIGHT;
  return cellRowHeight;
}

export function rowOffsets(
  rows: readonly PickerRow[],
  cellRowHeight: number,
): readonly number[] {
  return rows.reduce<{
    readonly total: number;
    readonly offsets: readonly number[];
  }>(
    (state, row) => {
      const total = state.total + rowHeight(row, cellRowHeight);
      return { total, offsets: [...state.offsets, total] };
    },
    { total: 0, offsets: [0] },
  ).offsets;
}

export function rowAt(offsets: readonly number[], y: number): number {
  const rowCount = offsets.length - 1;
  if (rowCount <= 0) return 0;
  const search = (low: number, high: number): number => {
    if (low >= high) return low;
    const middle = Math.ceil((low + high) / 2);
    const offset = offsets[middle];
    if (offset === undefined) return low;
    return offset <= y ? search(middle, high) : search(low, middle - 1);
  };
  return search(0, rowCount - 1);
}

export function rowWindow(
  offsets: readonly number[],
  scrollTop: number,
  viewportHeight: number,
  overscan: number,
): RowWindow {
  const rowCount = offsets.length - 1;
  if (rowCount <= 0) return { start: 0, end: 0 };
  const first = rowAt(offsets, Math.max(0, scrollTop));
  const last = rowAt(offsets, Math.max(0, scrollTop + viewportHeight - 1));
  return {
    start: Math.max(0, first - overscan),
    end: Math.min(rowCount, last + 1 + overscan),
  };
}

export function stickyHeaderRow(
  rows: readonly PickerRow[],
  offsets: readonly number[],
  scrollTop: number,
): number | null {
  const first = rowAt(offsets, Math.max(0, scrollTop));
  const headerIndex = rows.findLastIndex(
    (row, index) => index <= first && row.kind === "header",
  );
  return headerIndex === -1 ? null : headerIndex;
}

export function itemCount(rows: readonly PickerRow[]): number {
  return cellCount(rows);
}

function isCellsRow(row: PickerRow): row is CellsRow {
  return row.kind === "cells";
}

function containsIndex(row: PickerRow, index: number): boolean {
  return (
    isCellsRow(row) &&
    index >= row.firstIndex &&
    index < row.firstIndex + row.items.length
  );
}

export function rowOfItem(
  rows: readonly PickerRow[],
  index: number,
): number | null {
  const rowIndex = rows.findIndex((row) => containsIndex(row, index));
  return rowIndex === -1 ? null : rowIndex;
}

function cellAtColumn(row: CellsRow, column: number): number {
  return row.firstIndex + Math.min(column, row.items.length - 1);
}

function verticalMove(
  cellRows: readonly CellsRow[],
  current: number,
  column: number,
  step: number,
): FocusMove {
  const target = current + step;
  if (target < 0) return { kind: "exit-top" };
  const clamped = Math.min(target, cellRows.length - 1);
  if (clamped === current) return { kind: "none" };
  const targetRow = cellRows[clamped];
  if (targetRow === undefined) return { kind: "none" };
  return { kind: "index", index: cellAtColumn(targetRow, column) };
}

function stepMove(index: number, total: number, delta: number): FocusMove {
  const target = index + delta;
  return target >= 0 && target < total
    ? { kind: "index", index: target }
    : { kind: "none" };
}

function pageMove(
  cellRows: readonly CellsRow[],
  current: number,
  column: number,
  key: "PageUp" | "PageDown",
  pageRows: number,
): FocusMove {
  const rowsPerPage = Math.max(1, pageRows);
  if (key === "PageDown") {
    return verticalMove(cellRows, current, column, rowsPerPage);
  }
  if (current === 0) return { kind: "none" };
  return verticalMove(
    cellRows,
    current,
    column,
    -Math.min(current, rowsPerPage),
  );
}

function lateralMove(
  rows: readonly PickerRow[],
  row: CellsRow,
  index: number,
  key: "ArrowLeft" | "ArrowRight" | "Home" | "End",
): FocusMove {
  switch (key) {
    case "ArrowLeft":
      return stepMove(index, itemCount(rows), -1);
    case "ArrowRight":
      return stepMove(index, itemCount(rows), 1);
    case "Home":
      return { kind: "index", index: row.firstIndex };
    case "End":
      return { kind: "index", index: row.firstIndex + row.items.length - 1 };
  }
}

function rowwiseMove(
  cellRows: readonly CellsRow[],
  current: number,
  column: number,
  key: "ArrowUp" | "ArrowDown" | "PageUp" | "PageDown",
  pageRows: number,
): FocusMove {
  switch (key) {
    case "ArrowUp":
      return verticalMove(cellRows, current, column, -1);
    case "ArrowDown":
      return verticalMove(cellRows, current, column, 1);
    case "PageUp":
    case "PageDown":
      return pageMove(cellRows, current, column, key, pageRows);
  }
}

export function moveFocus(
  rows: readonly PickerRow[],
  index: number,
  key: FocusKey,
  pageRows: number,
): FocusMove {
  const cellRows = rows.filter(isCellsRow);
  const current = cellRows.findIndex((row) => containsIndex(row, index));
  if (current === -1) return { kind: "none" };
  const row = cellRows[current];
  if (row === undefined) return { kind: "none" };
  if (key === "ArrowLeft" || key === "ArrowRight") {
    return lateralMove(rows, row, index, key);
  }
  if (key === "Home" || key === "End") {
    return lateralMove(rows, row, index, key);
  }
  return rowwiseMove(cellRows, current, index - row.firstIndex, key, pageRows);
}

export function isFocusKey(key: string): key is FocusKey {
  return FOCUS_KEYS.some((focusKey) => focusKey === key);
}

export function itemAt(
  rows: readonly PickerRow[],
  index: number,
): PickerItem | null {
  const row = rows.find((candidate) => containsIndex(candidate, index));
  if (row === undefined || !isCellsRow(row)) return null;
  return row.items[index - row.firstIndex] ?? null;
}

export function rowCatalogIds(rows: readonly PickerRow[]): readonly string[] {
  return rows.flatMap((row) => {
    if (row.kind === "cells") return row.items.map((item) => item.catalogId);
    return row.kind === "header" && row.groupKind === "recent"
      ? []
      : [row.groupId];
  });
}
