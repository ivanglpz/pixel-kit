import { Search, SearchX, X } from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { isCatalogFontFamily } from "@/editor/constants/fonts";
import type { FontCategory } from "@/editor/core/fonts/types";
import { useFontRows } from "./useFontRows";
import { useRowFocus } from "@/editor/hooks/list/useRowFocus";
import { useScrollToRowOnMount } from "@/editor/hooks/list/useScrollToRowOnMount";
import { useVirtualRows } from "@/editor/hooks/list/useVirtualRows";
import {
  FilterChips,
  type FilterChipOption,
} from "@/editor/pickers/FilterChips";
import {
  firstFontRowIndex,
  isFontRowKey,
  moveFontFocus,
  type FontListRow,
} from "./font-rows";
import { FontList } from "./FontList";
import { useTranslations } from "next-intl";

interface FontBrowserProps {
  readonly selectedFamily: string | null;
  readonly onPick: (family: string) => void;
  readonly onClose: () => void;
}

const FONT_ROW_HEIGHT = 32;
const FONT_ROW_OVERSCAN = 6;
const FONTS_SOURCE_URL = "https://fonts.google.com";
const FONTS_SOURCE_LABEL = "Google Fonts · OFL";

function selectedRowIndex(
  rows: readonly FontListRow[],
  selectedFamily: string | null,
): number | null {
  const index = rows.findIndex(
    (row) => row.kind === "font" && row.family === selectedFamily,
  );
  return index === -1 ? null : index;
}

function categoryOptions(
  categories: readonly FontCategory[],
  allLabel: string,
  labelOf: (category: FontCategory) => string,
): readonly FilterChipOption<FontCategory>[] {
  return [
    { id: null, label: allLabel },
    ...categories.map((category) => ({
      id: category,
      label: labelOf(category),
    })),
  ];
}

function CenteredState({ children }: { readonly children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-subtle"
    >
      {children}
    </div>
  );
}

export function FontBrowser({
  selectedFamily,
  onPick,
  onClose,
}: FontBrowserProps) {
  const t = useTranslations("editor.fonts");
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { search, rows, pushRecentFont } = useFontRows(selectedFamily);
  const virtual = useVirtualRows(
    listRef,
    rows.length,
    FONT_ROW_HEIGHT,
    FONT_ROW_OVERSCAN,
  );

  const selectedIndex = selectedRowIndex(rows, selectedFamily);
  const firstIndex = firstFontRowIndex(rows);
  const isFocusedRowValid =
    focusedIndex !== null && rows[focusedIndex]?.kind === "font";
  const tabStopIndex = isFocusedRowValid
    ? focusedIndex
    : (selectedIndex ?? firstIndex);
  const query = search.text.trim();
  const resultCount = search.results.length;
  const countLabel = t("count", { count: resultCount });
  const summary =
    search.category === null
      ? countLabel
      : t("countIn", {
          count: countLabel,
          category: t(`categories.${search.category}`),
        });

  const resetList = () => {
    setFocusedIndex(null);
    if (listRef.current !== null) listRef.current.scrollTo({ top: 0 });
  };

  const focusRow = (index: number) => {
    setFocusedIndex(index);
    virtual.scrollToIndex(index);
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    search.setText(event.target.value);
    resetList();
  };

  const handleSelectCategory = (category: FontCategory | null) => {
    search.setCategory(category);
    resetList();
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && search.text !== "") {
      search.setText("");
      resetList();
      return;
    }
    if (event.key === "ArrowDown" && firstIndex !== null) {
      event.preventDefault();
      focusRow(firstIndex);
    }
  };

  const handleListKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!isFontRowKey(event.key)) return;
    event.preventDefault();
    const pageSize =
      listRef.current === null
        ? 1
        : Math.floor(listRef.current.clientHeight / FONT_ROW_HEIGHT);
    const move = moveFontFocus(rows, index, event.key, pageSize);
    if (move.kind === "exit-top") {
      inputRef.current?.focus();
      return;
    }
    if (move.kind === "index") focusRow(move.index);
  };

  const handleApply = (family: string, shouldClose: boolean) => {
    onPick(family);
    if (isCatalogFontFamily(family)) pushRecentFont(family);
    if (shouldClose) onClose();
  };

  useScrollToRowOnMount(listRef, selectedIndex, FONT_ROW_HEIGHT);
  useRowFocus(listRef, focusedIndex, virtual.start, virtual.end);

  const emptyState =
    rows.length === 0 ? (
      <CenteredState>
        <SearchX aria-hidden className="size-5 text-faint" />
        {search.category === null ? (
          <p>{t("noMatch", { query })}</p>
        ) : (
          <>
            <p>
              {t("noMatchIn", {
                query,
                category: t(`categories.${search.category}`),
              })}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleSelectCategory(null)}
            >
              {t("searchAll")}
            </Button>
          </>
        )}
      </CenteredState>
    ) : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-col gap-2 p-3 pb-2">
        <div className="flex h-8 items-center justify-between">
          <h2 className="text-sm font-semibold">{t("title")}</h2>
          <IconButton aria-label={t("close")} onClick={onClose}>
            <X />
          </IconButton>
        </div>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint"
          />
          <Input
            ref={inputRef}
            autoFocus
            value={search.text}
            onChange={handleTextChange}
            onKeyDown={handleInputKeyDown}
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <FilterChips
          aria-label={t("category")}
          options={categoryOptions(search.categories, t("all"), (category) =>
            t(`categories.${category}`),
          )}
          activeId={search.category}
          onSelect={handleSelectCategory}
        />
      </div>
      <FontList
        containerRef={listRef}
        rows={rows}
        start={virtual.start}
        end={virtual.end}
        totalHeight={virtual.totalHeight}
        rowHeight={FONT_ROW_HEIGHT}
        tabStopIndex={tabStopIndex}
        selectedFamily={selectedFamily}
        emptyState={emptyState}
        onScroll={virtual.handleScroll}
        onApply={handleApply}
        onFocusIndex={setFocusedIndex}
        onLeave={() => setFocusedIndex(null)}
        onListKeyDown={handleListKeyDown}
      />
      <footer className="flex h-8 shrink-0 items-center justify-between gap-2 border-t border-edge px-3 text-2xs text-faint">
        <span className="truncate">{summary}</span>
        <a
          href={FONTS_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 underline-offset-2 hover:text-subtle hover:underline"
        >
          {FONTS_SOURCE_LABEL}
        </a>
      </footer>
      <p className="sr-only" aria-live="polite">
        {countLabel}
      </p>
    </div>
  );
}
