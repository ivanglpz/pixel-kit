import { useFontSearch, type FontSearch } from "@/editor/bridge/useFontSearch";
import { isCatalogFontFamily } from "@/editor/constants/fonts";
import { buildFontRows, type FontListRow } from "./font-rows";
import { useRecentFonts } from "./useRecentFonts";

interface FontRows {
  readonly search: FontSearch;
  readonly rows: readonly FontListRow[];
  readonly pushRecentFont: (family: string) => void;
}

function fontRowsFor(
  search: FontSearch,
  recentFonts: readonly string[],
  selectedFamily: string | null,
): readonly FontListRow[] {
  return buildFontRows({
    results: search.results,
    recentFamilies: recentFonts,
    unknownFamily:
      selectedFamily === null || isCatalogFontFamily(selectedFamily)
        ? null
        : selectedFamily,
    isFiltered: search.text.trim() !== "" || search.category !== null,
  });
}

export function useFontRows(selectedFamily: string | null): FontRows {
  const search = useFontSearch();
  const { recentFonts, pushRecentFont } = useRecentFonts();

  const rows = fontRowsFor(search, recentFonts, selectedFamily);

  return { search, rows, pushRecentFont };
}
