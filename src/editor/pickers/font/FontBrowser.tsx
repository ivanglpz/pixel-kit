import { Search, SearchX, X } from "lucide-react";
import {
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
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
import { FontList, type FontListProps } from "./FontList";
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

interface VirtualWindow {
  readonly start: number;
  readonly end: number;
  readonly scrollToIndex: (index: number) => void;
}

function useFontFocus(
  rows: readonly FontListRow[],
  selectedFamily: string | null,
  listRef: RefObject<HTMLDivElement | null>,
  virtual: VirtualWindow,
) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const selectedIndex = selectedRowIndex(rows, selectedFamily);
  const firstIndex = firstFontRowIndex(rows);
  const isFocusedRowValid =
    focusedIndex !== null && rows[focusedIndex]?.kind === "font";
  const tabStopIndex = isFocusedRowValid
    ? focusedIndex
    : (selectedIndex ?? firstIndex);

  const resetList = () => {
    setFocusedIndex(null);
    if (listRef.current !== null) listRef.current.scrollTo({ top: 0 });
  };

  const focusRow = (index: number) => {
    setFocusedIndex(index);
    virtual.scrollToIndex(index);
  };

  useScrollToRowOnMount(listRef, selectedIndex, FONT_ROW_HEIGHT);
  useRowFocus(listRef, focusedIndex, virtual.start, virtual.end);

  return { tabStopIndex, firstIndex, setFocusedIndex, resetList, focusRow };
}

function pageSizeOf(list: HTMLDivElement | null) {
  return list === null ? 1 : Math.floor(list.clientHeight / FONT_ROW_HEIGHT);
}

type VirtualRows = Readonly<ReturnType<typeof useVirtualRows>>;
type FontFocus = Readonly<ReturnType<typeof useFontFocus>>;

function virtualProps(virtual: VirtualRows) {
  return {
    start: virtual.start,
    end: virtual.end,
    totalHeight: virtual.totalHeight,
    onScroll: virtual.handleScroll,
  };
}

function focusProps(focus: FontFocus) {
  return {
    tabStopIndex: focus.tabStopIndex,
    onFocusIndex: focus.setFocusedIndex,
    onLeave: () => focus.setFocusedIndex(null),
  };
}

function applyFontMove(
  move: ReturnType<typeof moveFontFocus>,
  focusInput: () => void,
  focusRow: (index: number) => void,
) {
  if (move.kind === "exit-top") focusInput();
  if (move.kind === "index") focusRow(move.index);
}

function useFontListState(
  selectedFamily: string | null,
  rows: readonly FontListRow[],
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const virtual = useVirtualRows(
    listRef,
    rows.length,
    FONT_ROW_HEIGHT,
    FONT_ROW_OVERSCAN,
  );
  const focus = useFontFocus(rows, selectedFamily, listRef, virtual);

  return { inputRef, listRef, virtual, focus };
}

function useFontBrowserList(
  selectedFamily: string | null,
  rows: readonly FontListRow[],
) {
  const { inputRef, listRef, virtual, focus } = useFontListState(
    selectedFamily,
    rows,
  );

  const onListKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!isFontRowKey(event.key)) return;
    event.preventDefault();
    const move = moveFontFocus(
      rows,
      index,
      event.key,
      pageSizeOf(listRef.current),
    );
    applyFontMove(move, () => inputRef.current?.focus(), focus.focusRow);
  };

  return {
    listProps: {
      containerRef: listRef,
      rows,
      selectedFamily,
      ...virtualProps(virtual),
      ...focusProps(focus),
      rowHeight: FONT_ROW_HEIGHT,
      onListKeyDown,
    },
    searchLinks: {
      inputRef,
      firstIndex: focus.firstIndex,
      onFocusRow: focus.focusRow,
      onReset: focus.resetList,
    },
  };
}

function FontTitleRow({ onClose }: { readonly onClose: () => void }) {
  const t = useTranslations("editor.fonts");

  return (
    <div className="flex h-8 items-center justify-between">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <IconButton aria-label={t("close")} onClick={onClose}>
        <X />
      </IconButton>
    </div>
  );
}

interface FontSearchInputProps {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly text: string;
  readonly firstIndex: number | null;
  readonly onChange: (text: string) => void;
  readonly onFocusRow: (index: number) => void;
}

function FontSearchInput({
  inputRef,
  text,
  firstIndex,
  onChange,
  onFocusRow,
}: FontSearchInputProps) {
  const t = useTranslations("editor.fonts");

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && text !== "") {
      onChange("");
      return;
    }
    if (event.key === "ArrowDown" && firstIndex !== null) {
      event.preventDefault();
      onFocusRow(firstIndex);
    }
  };

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint"
      />
      <Input
        ref={inputRef}
        autoFocus
        value={text}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        aria-label={t("search")}
        placeholder={t("searchPlaceholder")}
        className="h-8 pl-8 text-sm"
      />
    </div>
  );
}

interface FontCategoryChipsProps {
  readonly categories: readonly FontCategory[];
  readonly activeId: FontCategory | null;
  readonly onSelect: (category: FontCategory | null) => void;
}

function FontCategoryChips({
  categories,
  activeId,
  onSelect,
}: FontCategoryChipsProps) {
  const t = useTranslations("editor.fonts");

  return (
    <FilterChips
      aria-label={t("category")}
      options={categoryOptions(categories, t("all"), (category) =>
        t(`categories.${category}`),
      )}
      activeId={activeId}
      onSelect={onSelect}
    />
  );
}

interface FontSearchBarProps {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly text: string;
  readonly category: FontCategory | null;
  readonly categories: readonly FontCategory[];
  readonly firstIndex: number | null;
  readonly onTextChange: (text: string) => void;
  readonly onCategoryChange: (category: FontCategory | null) => void;
  readonly onReset: () => void;
  readonly onFocusRow: (index: number) => void;
  readonly onClose: () => void;
}

function FontSearchBar({
  inputRef,
  text,
  category,
  categories,
  firstIndex,
  onTextChange,
  onCategoryChange,
  onReset,
  onFocusRow,
  onClose,
}: FontSearchBarProps) {
  const handleTextChange = (value: string) => {
    onTextChange(value);
    onReset();
  };

  return (
    <div className="flex shrink-0 flex-col gap-2 p-3 pb-2">
      <FontTitleRow onClose={onClose} />
      <FontSearchInput
        inputRef={inputRef}
        text={text}
        firstIndex={firstIndex}
        onChange={handleTextChange}
        onFocusRow={onFocusRow}
      />
      <FontCategoryChips
        categories={categories}
        activeId={category}
        onSelect={onCategoryChange}
      />
    </div>
  );
}

interface FontEmptyStateProps {
  readonly query: string;
  readonly category: FontCategory | null;
  readonly onSearchAll: () => void;
}

function FontEmptyState({ query, category, onSearchAll }: FontEmptyStateProps) {
  const t = useTranslations("editor.fonts");

  return (
    <CenteredState>
      <SearchX aria-hidden className="size-5 text-faint" />
      {category === null ? (
        <p>{t("noMatch", { query })}</p>
      ) : (
        <>
          <p>
            {t("noMatchIn", { query, category: t(`categories.${category}`) })}
          </p>
          <Button variant="ghost" size="sm" onClick={onSearchAll}>
            {t("searchAll")}
          </Button>
        </>
      )}
    </CenteredState>
  );
}

type FontResultsProps = Omit<FontListProps, "emptyState"> & FontEmptyStateProps;

function FontResults({
  query,
  category,
  onSearchAll,
  ...listProps
}: FontResultsProps) {
  const emptyState =
    listProps.rows.length === 0 ? (
      <FontEmptyState
        query={query}
        category={category}
        onSearchAll={onSearchAll}
      />
    ) : null;

  return <FontList {...listProps} emptyState={emptyState} />;
}

interface FontFooterProps {
  readonly count: number;
  readonly category: FontCategory | null;
}

function FontFooter({ count, category }: FontFooterProps) {
  const t = useTranslations("editor.fonts");

  const countLabel = t("count", { count });
  const summary =
    category === null
      ? countLabel
      : t("countIn", {
          count: countLabel,
          category: t(`categories.${category}`),
        });

  return (
    <>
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
    </>
  );
}

export function FontBrowser({
  selectedFamily,
  onPick,
  onClose,
}: FontBrowserProps) {
  const { search, rows, pushRecentFont } = useFontRows(selectedFamily);
  const list = useFontBrowserList(selectedFamily, rows);

  const handleCategoryChange = (category: FontCategory | null) => {
    search.setCategory(category);
    list.searchLinks.onReset();
  };

  const handleApply = (family: string, shouldClose: boolean) => {
    onPick(family);
    if (isCatalogFontFamily(family)) pushRecentFont(family);
    if (shouldClose) onClose();
  };

  return (
    <div className="flex h-full flex-col">
      <FontSearchBar
        {...list.searchLinks}
        text={search.text}
        category={search.category}
        categories={search.categories}
        onTextChange={search.setText}
        onCategoryChange={handleCategoryChange}
        onClose={onClose}
      />
      <FontResults
        {...list.listProps}
        query={search.text.trim()}
        category={search.category}
        onSearchAll={() => handleCategoryChange(null)}
        onApply={handleApply}
      />
      <FontFooter count={search.results.length} category={search.category} />
    </div>
  );
}
