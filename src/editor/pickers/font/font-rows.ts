import type { FontCatalogEntry } from "@/editor/core/fonts/types";

export type FontSection = "current" | "recent" | "all";

export type FontListRow =
  | {
      readonly kind: "header";
      readonly key: string;
      readonly section: FontSection;
    }
  | {
      readonly kind: "font";
      readonly key: string;
      readonly family: string;
      readonly entry: FontCatalogEntry | null;
    };

export interface FontRowsInput {
  readonly results: readonly FontCatalogEntry[];
  readonly recentFamilies: readonly string[];
  readonly unknownFamily: string | null;
  readonly isFiltered: boolean;
}

export type FontRowMove =
  | { readonly kind: "index"; readonly index: number }
  | { readonly kind: "exit-top" }
  | { readonly kind: "none" };

const FONT_ROW_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
] as const;
type FontRowKey = (typeof FONT_ROW_KEYS)[number];

function headerRow(section: FontSection): FontListRow {
  return { kind: "header", key: `header:${section}`, section };
}

function fontRow(section: string, entry: FontCatalogEntry): FontListRow {
  return {
    kind: "font",
    key: `${section}:${entry.family}`,
    family: entry.family,
    entry,
  };
}

function recentEntries(
  results: readonly FontCatalogEntry[],
  recentFamilies: readonly string[],
): readonly FontCatalogEntry[] {
  return recentFamilies.flatMap((family) => {
    const entry = results.find((candidate) => candidate.family === family);
    return entry === undefined ? [] : [entry];
  });
}

export function buildFontRows({
  results,
  recentFamilies,
  unknownFamily,
  isFiltered,
}: FontRowsInput): readonly FontListRow[] {
  const allRows = results.map((entry) => fontRow("all", entry));
  if (isFiltered) return allRows;
  const currentRows: readonly FontListRow[] =
    unknownFamily === null
      ? []
      : [
          headerRow("current"),
          {
            kind: "font",
            key: `current:${unknownFamily}`,
            family: unknownFamily,
            entry: null,
          },
        ];
  const recent = recentEntries(results, recentFamilies);
  const recentRows: readonly FontListRow[] =
    recent.length === 0
      ? []
      : [
          headerRow("recent"),
          ...recent.map((entry) => fontRow("recent", entry)),
        ];
  if (currentRows.length === 0 && recentRows.length === 0) return allRows;
  return [...currentRows, ...recentRows, headerRow("all"), ...allRows];
}

export function isFontRowKey(key: string): key is FontRowKey {
  return FONT_ROW_KEYS.some((candidate) => candidate === key);
}

function fontRowIndices(rows: readonly FontListRow[]): readonly number[] {
  return rows.flatMap((row, index) => (row.kind === "font" ? [index] : []));
}

export function firstFontRowIndex(rows: readonly FontListRow[]): number | null {
  return fontRowIndices(rows)[0] ?? null;
}

export function moveFontFocus(
  rows: readonly FontListRow[],
  from: number,
  key: FontRowKey,
  pageSize: number,
): FontRowMove {
  const indices = fontRowIndices(rows);
  const position = indices.indexOf(from);
  if (indices.length === 0 || position === -1) return { kind: "none" };
  if (key === "ArrowUp" && position === 0) return { kind: "exit-top" };
  const last = indices.length - 1;
  const step = Math.max(1, pageSize);
  const targets: Readonly<Record<FontRowKey, number>> = {
    ArrowUp: position - 1,
    ArrowDown: Math.min(last, position + 1),
    PageUp: Math.max(0, position - step),
    PageDown: Math.min(last, position + step),
    Home: 0,
    End: last,
  };
  const index = indices[targets[key]];
  if (index === undefined) return { kind: "none" };
  return { kind: "index", index };
}
