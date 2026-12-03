import { Search, SearchX, X } from "lucide-react";
import {
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import {
  ICON_CELL_SIZES,
  ICON_GRID_GAP,
  ICON_GRID_OVERSCAN,
  ICON_GRID_SKELETON_ROWS,
} from "./constants";
import { useIconSearch, type IconSearchResult } from "./useIconSearch";
import { useIconSets, type IconSetState } from "./useIconSets";
import { useInsertIcon, type IconPickHandler } from "./useInsertIcon";
import { usePreviewTheme } from "@/editor/hooks/usePreviewTheme";
import { useVirtualGrid } from "@/editor/hooks/list/useVirtualGrid";
import type { ParsedIconName } from "@/editor/icon-catalogs/icon-name";
import {
  INITIAL_ICON_PICKER_STATE,
  iconPickerReducer,
  type IconPickerEvent,
  type IconPickerState,
} from "@/editor/icon-catalogs/picker-state";
import { findCatalog } from "@/editor/icon-catalogs/catalog-lookup";
import { catalogsInGroup, filterGroup } from "@/editor/icon-catalogs/registry";
import type {
  CatalogFilter,
  IconCatalog,
  IconCatalogGroup,
  PreviewTheme,
} from "@/editor/icon-catalogs/types";
import {
  FilterChips,
  type FilterChipOption,
} from "@/editor/pickers/FilterChips";
import { SegmentedControl } from "@/editor/sidebar/primitives/SegmentedControl";
import {
  buildPickerRows,
  isFocusKey,
  itemAt,
  itemCount,
  moveFocus,
  rowCatalogIds,
  type PickerGroup,
  type PickerItem,
  type PickerRow,
} from "@/editor/hooks/list/virtual-grid";
import type { IconInsertHandler } from "./IconCell";
import { IconGrid, type IconGridProps } from "./IconGrid";
import { PickerFooter } from "./PickerFooter";
import { useTranslations } from "next-intl";

interface IconBrowserProps {
  readonly selectedIcon: ParsedIconName | null;
  readonly onPick: IconPickHandler;
  readonly onClose: () => void;
}

type BrowserStatus =
  | { readonly kind: "loading" }
  | { readonly kind: "index-error"; readonly retry: () => void }
  | {
      readonly kind: "set-error";
      readonly catalogName: string;
      readonly retry: () => void;
    }
  | { readonly kind: "empty" }
  | { readonly kind: "ready" };

interface BrowserView {
  readonly group: IconCatalogGroup;
  readonly activeCatalog: IconCatalog | null;
  readonly activeItem: PickerItem | null;
  readonly status: BrowserStatus;
  readonly tabStopIndex: number;
}

interface ScrollControls {
  readonly scrollToTop: () => void;
  readonly scrollToItem: (index: number) => void;
}

interface KeyGrid {
  readonly rows: readonly PickerRow[];
  readonly pageRows: number;
}

interface FocusActions {
  readonly focusItem: (index: number) => void;
  readonly markFocus: (index: number) => void;
  readonly leave: () => void;
}

interface ChangeActions {
  readonly changeText: (text: string) => void;
  readonly selectGroup: (group: IconCatalogGroup) => void;
  readonly selectCatalog: (catalogId: string) => void;
  readonly selectChip: (
    group: IconCatalogGroup,
    catalogId: string | null,
  ) => void;
}

interface KeyHandlers {
  readonly handleInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  readonly handleGridKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => void;
}

type PickerDispatch = (event: IconPickerEvent) => void;

const FIRST_ITEM_INDEX = 0;
const GROUP_VALUES = ["icons", "logos"] as const;

function catalogOptions(
  group: IconCatalogGroup,
  allLabel: string,
): readonly FilterChipOption<string>[] {
  return [
    { id: null, label: allLabel },
    ...catalogsInGroup(group).map((catalog) => ({
      id: catalog.id,
      label: catalog.name,
    })),
  ];
}

function pickerGroup(filter: CatalogFilter): IconCatalogGroup {
  return filterGroup(filter) ?? "icons";
}

function gridLayout(group: IconCatalogGroup) {
  const cellSize = ICON_CELL_SIZES[group];
  return {
    cellWidth: cellSize.width,
    cellRowHeight: cellSize.height + ICON_GRID_GAP,
    gap: ICON_GRID_GAP,
    overscan: ICON_GRID_OVERSCAN,
  };
}

function searchGroups(search: IconSearchResult): readonly PickerGroup[] {
  return search.kind === "ready" ? search.groups : [];
}

function rowsBuilder(search: IconSearchResult, filter: CatalogFilter) {
  const mode = filter.kind === "all" ? "grouped" : "single";
  return (columns: number) =>
    buildPickerRows(searchGroups(search), columns, mode);
}

function visibleCatalogIds(
  filter: CatalogFilter,
  rows: readonly PickerRow[],
  start: number,
  end: number,
): readonly string[] {
  return [
    ...filterCatalogIds(filter),
    ...rowCatalogIds(rows.slice(start, end)),
  ];
}

function browserStatus(
  search: IconSearchResult,
  activeSetState: IconSetState | null,
  activeCatalogName: string | null,
  hasItems: boolean,
): BrowserStatus {
  if (search.kind === "loading") return { kind: "loading" };
  if (search.kind === "error") {
    return { kind: "index-error", retry: search.retry };
  }
  if (activeCatalogName !== null && activeSetState?.kind === "error") {
    return {
      kind: "set-error",
      catalogName: activeCatalogName,
      retry: activeSetState.retry,
    };
  }
  return hasItems ? { kind: "ready" } : { kind: "empty" };
}

function catalogTotal(groups: readonly PickerGroup[]): number {
  return groups.reduce(
    (total, group) => (group.kind === "catalog" ? total + group.total : total),
    0,
  );
}

function filterCatalogIds(filter: CatalogFilter): readonly string[] {
  return filter.kind === "catalog" ? [filter.catalogId] : [];
}

function CenteredState({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-subtle">
      {children}
    </div>
  );
}

function deriveBrowserView(
  state: IconPickerState,
  search: IconSearchResult,
  sets: ReadonlyMap<string, IconSetState>,
  rows: readonly PickerRow[],
  hoveredItem: PickerItem | null,
): BrowserView {
  const activeCatalog =
    state.filter.kind === "catalog"
      ? findCatalog(state.filter.catalogId)
      : null;
  const focusedItem =
    state.focusedIndex === null ? null : itemAt(rows, state.focusedIndex);
  const activeSetState =
    state.filter.kind === "catalog"
      ? (sets.get(state.filter.catalogId) ?? null)
      : null;

  return {
    group: pickerGroup(state.filter),
    activeCatalog,
    activeItem: hoveredItem ?? focusedItem,
    status: browserStatus(
      search,
      activeSetState,
      activeCatalog === null ? null : activeCatalog.name,
      itemCount(rows) > 0,
    ),
    tabStopIndex:
      state.focusedIndex === null ? FIRST_ITEM_INDEX : state.focusedIndex,
  };
}

function createFocusActions(
  dispatch: PickerDispatch,
  scroll: ScrollControls,
): FocusActions {
  const markFocus = (index: number) => dispatch({ kind: "focus-moved", index });

  const focusItem = (index: number) => {
    markFocus(index);
    scroll.scrollToItem(index);
  };

  const leave = () => dispatch({ kind: "focus-moved", index: null });

  return { focusItem, markFocus, leave };
}

function createChangeActions(
  dispatch: PickerDispatch,
  setHoveredItem: (item: PickerItem | null) => void,
  scroll: ScrollControls,
): ChangeActions {
  const resetView = () => {
    setHoveredItem(null);
    scroll.scrollToTop();
  };

  const changeText = (text: string) => {
    dispatch({ kind: "text-changed", text });
    resetView();
  };

  const selectGroup = (group: IconCatalogGroup) => {
    dispatch({ kind: "all-selected", group });
    resetView();
  };

  const selectCatalog = (catalogId: string) => {
    dispatch({ kind: "catalog-selected", catalogId });
    resetView();
  };

  const selectChip = (group: IconCatalogGroup, catalogId: string | null) => {
    if (catalogId === null) selectGroup(group);
    else selectCatalog(catalogId);
  };

  return { changeText, selectGroup, selectCatalog, selectChip };
}

function createKeyHandlers(
  text: string,
  grid: KeyGrid,
  inputRef: RefObject<HTMLInputElement | null>,
  focus: FocusActions,
  change: ChangeActions,
): KeyHandlers {
  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && text !== "") {
      change.changeText("");
      return;
    }
    if (event.key === "ArrowDown" && itemCount(grid.rows) > 0) {
      event.preventDefault();
      focus.focusItem(FIRST_ITEM_INDEX);
    }
  };

  const handleGridKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!isFocusKey(event.key)) return;
    event.preventDefault();
    const move = moveFocus(grid.rows, index, event.key, grid.pageRows);
    if (move.kind === "exit-top") {
      inputRef.current?.focus();
      return;
    }
    if (move.kind === "index") focus.focusItem(move.index);
  };

  return { handleInputKeyDown, handleGridKeyDown };
}

function usePickerBase() {
  const [state, dispatch] = useReducer(
    iconPickerReducer,
    INITIAL_ICON_PICKER_STATE,
  );
  const [hoveredItem, setHoveredItem] = useState<PickerItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  return { state, dispatch, hoveredItem, setHoveredItem, inputRef, gridRef };
}

function useIconPickerData(
  state: IconPickerState,
  gridRef: RefObject<HTMLDivElement | null>,
) {
  const search = useIconSearch(state.text, state.filter);
  const grid = useVirtualGrid(
    gridRef,
    gridLayout(pickerGroup(state.filter)),
    rowsBuilder(search, state.filter),
    state.focusedIndex,
  );
  const sets = useIconSets(
    visibleCatalogIds(state.filter, grid.rows, grid.start, grid.end),
  );

  return { search, grid, sets };
}

function useFooterSummary(
  search: IconSearchResult,
  filter: CatalogFilter,
): string {
  const t = useTranslations("editor.icons");
  const group = pickerGroup(filter);

  if (search.kind === "loading") return t("loadingSummary", { group });
  if (search.kind === "error") return t("loadError", { group });
  const count = t("count", { group, total: catalogTotal(search.groups) });
  if (filter.kind === "catalog") {
    const catalog = findCatalog(filter.catalogId);
    return catalog === null
      ? count
      : t("withCatalog", { count, catalog: catalog.name });
  }
  const catalogs = search.groups.filter((item) => item.kind === "catalog");
  return t("inCatalogs", { count, catalogs: catalogs.length });
}

function useIconBrowser(onPick: IconPickHandler, onClose: () => void) {
  const base = usePickerBase();
  const theme = usePreviewTheme();
  const insertIcon = useInsertIcon(onPick);
  const { search, grid, sets } = useIconPickerData(base.state, base.gridRef);
  const summary = useFooterSummary(search, base.state.filter);
  const { state, dispatch, hoveredItem, setHoveredItem } = base;
  const view = deriveBrowserView(state, search, sets, grid.rows, hoveredItem);
  const focus = createFocusActions(dispatch, grid);
  const change = createChangeActions(dispatch, setHoveredItem, grid);
  const keys = createKeyHandlers(
    state.text,
    grid,
    base.inputRef,
    focus,
    change,
  );

  const onInsert: IconInsertHandler = (set, name, variant, shouldClose) => {
    if (insertIcon(set, name, variant) && shouldClose) onClose();
  };

  return {
    search,
    footer: { activeItem: view.activeItem, sets, theme, summary },
    header: { text: state.text, view, inputRef: base.inputRef, change, keys },
    body: {
      gridRef: base.gridRef,
      grid,
      sets,
      theme,
      view,
      query: state.text.trim(),
      focus,
      change,
      keys,
      onInsert,
      onHover: setHoveredItem,
    },
  };
}

function LoadingSkeleton({
  group,
  columns,
}: {
  readonly group: IconCatalogGroup;
  readonly columns: number;
}) {
  const t = useTranslations("editor.icons");
  const cellClass =
    group === "logos"
      ? "h-18 w-20 animate-pulse rounded-md bg-field motion-reduce:animate-none"
      : "size-9 animate-pulse rounded-md bg-field motion-reduce:animate-none";

  return (
    <div
      role="status"
      aria-label={t("loading", { group })}
      className="flex flex-wrap gap-1 pt-2"
    >
      {Array.from({ length: columns * ICON_GRID_SKELETON_ROWS }, (_, index) => (
        <div key={index} className={cellClass} />
      ))}
    </div>
  );
}

function RetryState({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  const t = useTranslations("editor.icons");

  return (
    <CenteredState>
      <p>{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        {t("retry")}
      </Button>
    </CenteredState>
  );
}

interface EmptyResultsProps {
  readonly query: string;
  readonly catalog: IconCatalog | null;
  readonly onSearchAll: (group: IconCatalogGroup) => void;
}

function EmptyResults({ query, catalog, onSearchAll }: EmptyResultsProps) {
  const t = useTranslations("editor.icons");

  return (
    <CenteredState>
      <SearchX aria-hidden className="size-5 text-faint" />
      {catalog === null ? (
        <p>{t("noResults", { query })}</p>
      ) : (
        <>
          <p>{t("noResultsIn", { query, catalog: catalog.name })}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSearchAll(catalog.group)}
          >
            {t("searchAll")}
          </Button>
        </>
      )}
    </CenteredState>
  );
}

interface StatusViewProps {
  readonly view: BrowserView;
  readonly query: string;
  readonly columns: number;
  readonly onSearchAll: (group: IconCatalogGroup) => void;
}

function StatusView({ view, query, columns, onSearchAll }: StatusViewProps) {
  const t = useTranslations("editor.icons");
  const { status, group, activeCatalog } = view;

  switch (status.kind) {
    case "loading":
      return <LoadingSkeleton group={group} columns={columns} />;
    case "index-error":
      return (
        <RetryState
          message={t("indexError", { group })}
          onRetry={status.retry}
        />
      );
    case "set-error":
      return (
        <RetryState
          message={t("setError", { group, catalog: status.catalogName })}
          onRetry={status.retry}
        />
      );
    case "empty":
      return (
        <EmptyResults
          query={query}
          catalog={activeCatalog}
          onSearchAll={onSearchAll}
        />
      );
    case "ready":
      return null;
  }
}

function Attribution({
  group,
  catalog,
}: {
  readonly group: IconCatalogGroup;
  readonly catalog: IconCatalog | null;
}) {
  const t = useTranslations("editor.icons");
  if (catalog === null) return null;

  return (
    <p className="py-3 text-2xs text-faint">
      {t("attribution", {
        group,
        catalog: catalog.name,
        license: catalog.license.title,
      })}
      <a
        href={catalog.homepage}
        target="_blank"
        rel="noreferrer"
        className="underline-offset-2 hover:text-subtle hover:underline"
      >
        {new URL(catalog.homepage).host}
      </a>
    </p>
  );
}

interface BrowserBodyProps {
  readonly gridRef: RefObject<HTMLDivElement | null>;
  readonly grid: IconGridProps["grid"];
  readonly sets: ReadonlyMap<string, IconSetState>;
  readonly theme: PreviewTheme;
  readonly view: BrowserView;
  readonly query: string;
  readonly focus: FocusActions;
  readonly change: ChangeActions;
  readonly keys: KeyHandlers;
  readonly onInsert: IconInsertHandler;
  readonly onHover: (item: PickerItem | null) => void;
  readonly selectedIcon: ParsedIconName | null;
  readonly onClose: () => void;
}

function BrowserBody(props: BrowserBodyProps) {
  const { view, focus, change, keys } = props;
  const statusView =
    view.status.kind === "ready" ? null : (
      <StatusView
        view={view}
        query={props.query}
        columns={props.grid.columns}
        onSearchAll={change.selectGroup}
      />
    );

  return (
    <IconGrid
      containerRef={props.gridRef}
      grid={props.grid}
      sets={props.sets}
      group={view.group}
      theme={props.theme}
      tabStopIndex={view.tabStopIndex}
      selectedIcon={props.selectedIcon}
      status={statusView}
      attribution={
        <Attribution group={view.group} catalog={view.activeCatalog} />
      }
      onInsert={props.onInsert}
      onClose={props.onClose}
      onFocusIndex={focus.markFocus}
      onHover={props.onHover}
      onGridKeyDown={keys.handleGridKeyDown}
      onSeeAll={change.selectCatalog}
      onLeave={focus.leave}
    />
  );
}

function BrowserTitle({ onClose }: { readonly onClose: () => void }) {
  const t = useTranslations("editor.icons");

  return (
    <div className="flex h-8 items-center justify-between">
      <h2 className="text-sm font-semibold">{t("title")}</h2>
      <IconButton aria-label={t("close")} onClick={onClose}>
        <X />
      </IconButton>
    </div>
  );
}

interface SearchFieldProps {
  readonly text: string;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly onChange: (text: string) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

function SearchField({
  text,
  inputRef,
  onChange,
  onKeyDown,
}: SearchFieldProps) {
  const t = useTranslations("editor.icons");

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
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
        onChange={handleChange}
        onKeyDown={onKeyDown}
        aria-label={t("search")}
        placeholder={t("searchPlaceholder")}
        className="h-8 pl-8 text-sm"
      />
    </div>
  );
}

interface BrowserHeaderProps {
  readonly text: string;
  readonly view: BrowserView;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly change: ChangeActions;
  readonly keys: KeyHandlers;
  readonly onClose: () => void;
}

function BrowserHeader(props: BrowserHeaderProps) {
  const t = useTranslations("editor.icons");
  const { change } = props;
  const { group, activeCatalog } = props.view;
  const groupOptions = GROUP_VALUES.map((value) => ({
    value,
    label: t(`groups.${value}`),
    icon: null,
  }));

  return (
    <div className="flex shrink-0 flex-col gap-2 p-3 pb-2">
      <BrowserTitle onClose={props.onClose} />
      <SearchField
        text={props.text}
        inputRef={props.inputRef}
        onChange={change.changeText}
        onKeyDown={props.keys.handleInputKeyDown}
      />
      <SegmentedControl
        aria-label={t("type")}
        value={group}
        options={groupOptions}
        onChange={change.selectGroup}
      />
      <FilterChips
        aria-label={t("catalog")}
        options={catalogOptions(group, t("all"))}
        activeId={activeCatalog === null ? null : activeCatalog.id}
        onSelect={(catalogId) => change.selectChip(group, catalogId)}
      />
      {group === "logos" ? (
        <p className="text-2xs text-subtle">{t("logosNotice")}</p>
      ) : null}
    </div>
  );
}

function ResultsAnnouncer({ search }: { readonly search: IconSearchResult }) {
  const t = useTranslations("editor.icons");

  return (
    <p className="sr-only" aria-live="polite">
      {search.kind === "ready"
        ? t("results", { total: catalogTotal(search.groups) })
        : ""}
    </p>
  );
}

export function IconBrowser({
  selectedIcon,
  onPick,
  onClose,
}: IconBrowserProps) {
  const browser = useIconBrowser(onPick, onClose);

  return (
    <div className="flex h-full flex-col">
      <BrowserHeader {...browser.header} onClose={onClose} />
      <BrowserBody
        {...browser.body}
        selectedIcon={selectedIcon}
        onClose={onClose}
      />
      <PickerFooter {...browser.footer} />
      <ResultsAnnouncer search={browser.search} />
    </div>
  );
}
