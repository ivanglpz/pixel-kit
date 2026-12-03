import { Search, SearchX, X } from "lucide-react";
import {
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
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
} from "@/editor/icon-catalogs/picker-state";
import { findCatalog } from "@/editor/icon-catalogs/catalog-lookup";
import {
  catalogsInGroup,
  filterGroup,
  type LoadedIconSet,
} from "@/editor/icon-catalogs/registry";
import type {
  CatalogFilter,
  IconCatalogGroup,
  IconVariant,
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
import { IconGrid } from "./IconGrid";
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

export function IconBrowser({
  selectedIcon,
  onPick,
  onClose,
}: IconBrowserProps) {
  const t = useTranslations("editor.icons");
  const [state, dispatch] = useReducer(
    iconPickerReducer,
    INITIAL_ICON_PICKER_STATE,
  );
  const [hoveredItem, setHoveredItem] = useState<PickerItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const theme = usePreviewTheme();
  const insertIcon = useInsertIcon(onPick);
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

  const group = pickerGroup(state.filter);
  const groups = searchGroups(search);
  const focusedItem =
    state.focusedIndex === null ? null : itemAt(grid.rows, state.focusedIndex);
  const activeItem = hoveredItem ?? focusedItem;
  const activeCatalog =
    state.filter.kind === "catalog"
      ? findCatalog(state.filter.catalogId)
      : null;
  const activeSetState: IconSetState | null =
    state.filter.kind === "catalog"
      ? (sets.get(state.filter.catalogId) ?? null)
      : null;
  const query = state.text.trim();
  const status = browserStatus(
    search,
    activeSetState,
    activeCatalog === null ? null : activeCatalog.name,
    itemCount(grid.rows) > 0,
  );
  const groupOptions = GROUP_VALUES.map((value) => ({
    value,
    label: t(`groups.${value}`),
    icon: null,
  }));

  const describeFooter = () => {
    if (search.kind === "loading") return t("loadingSummary", { group });
    if (search.kind === "error") return t("loadError", { group });
    const count = t("count", { group, total: catalogTotal(search.groups) });
    if (state.filter.kind === "catalog") {
      const catalog = findCatalog(state.filter.catalogId);
      return catalog === null
        ? count
        : t("withCatalog", { count, catalog: catalog.name });
    }
    const catalogs = search.groups.filter(
      (item) => item.kind === "catalog",
    ).length;
    return t("inCatalogs", { count, catalogs });
  };

  const resetView = () => {
    setHoveredItem(null);
    grid.scrollToTop();
  };

  const focusItem = (index: number) => {
    dispatch({ kind: "focus-moved", index });
    grid.scrollToItem(index);
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    dispatch({ kind: "text-changed", text: event.target.value });
    resetView();
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && state.text !== "") {
      dispatch({ kind: "text-changed", text: "" });
      resetView();
      return;
    }
    if (event.key === "ArrowDown" && itemCount(grid.rows) > 0) {
      event.preventDefault();
      focusItem(FIRST_ITEM_INDEX);
    }
  };

  const handleSelectGroup = (next: IconCatalogGroup) => {
    dispatch({ kind: "all-selected", group: next });
    resetView();
  };

  const handleSelectCatalog = (catalogId: string) => {
    dispatch({ kind: "catalog-selected", catalogId });
    resetView();
  };

  const handleSelectChip = (catalogId: string | null) => {
    if (catalogId === null) handleSelectGroup(group);
    else handleSelectCatalog(catalogId);
  };

  const handleInsert = (
    set: LoadedIconSet,
    name: string,
    variant: IconVariant,
    shouldClose: boolean,
  ) => {
    if (insertIcon(set, name, variant) && shouldClose) onClose();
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
    if (move.kind === "index") focusItem(move.index);
  };

  const statusView = (
    <>
      {status.kind === "loading" && (
        <div
          role="status"
          aria-label={t("loading", { group })}
          className="flex flex-wrap gap-1 pt-2"
        >
          {Array.from(
            { length: grid.columns * ICON_GRID_SKELETON_ROWS },
            (_, index) => (
              <div
                key={index}
                className={
                  group === "logos"
                    ? "h-18 w-20 animate-pulse rounded-md bg-field motion-reduce:animate-none"
                    : "size-9 animate-pulse rounded-md bg-field motion-reduce:animate-none"
                }
              />
            ),
          )}
        </div>
      )}
      {status.kind === "index-error" && (
        <CenteredState>
          <p>{t("indexError", { group })}</p>
          <Button variant="outline" size="sm" onClick={status.retry}>
            {t("retry")}
          </Button>
        </CenteredState>
      )}
      {status.kind === "set-error" && (
        <CenteredState>
          <p>{t("setError", { group, catalog: status.catalogName })}</p>
          <Button variant="outline" size="sm" onClick={status.retry}>
            {t("retry")}
          </Button>
        </CenteredState>
      )}
      {status.kind === "empty" && (
        <CenteredState>
          <SearchX aria-hidden className="size-5 text-faint" />
          {activeCatalog === null ? (
            <p>{t("noResults", { query })}</p>
          ) : (
            <>
              <p>{t("noResultsIn", { query, catalog: activeCatalog.name })}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSelectGroup(activeCatalog.group)}
              >
                {t("searchAll")}
              </Button>
            </>
          )}
        </CenteredState>
      )}
    </>
  );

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
            value={state.text}
            onChange={handleTextChange}
            onKeyDown={handleInputKeyDown}
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            className="h-8 pl-8 text-sm"
          />
        </div>
        <SegmentedControl
          aria-label={t("type")}
          value={group}
          options={groupOptions}
          onChange={handleSelectGroup}
        />
        <FilterChips
          aria-label={t("catalog")}
          options={catalogOptions(group, t("all"))}
          activeId={activeCatalog === null ? null : activeCatalog.id}
          onSelect={handleSelectChip}
        />
        {group === "logos" ? (
          <p className="text-2xs text-subtle">{t("logosNotice")}</p>
        ) : null}
      </div>
      <IconGrid
        containerRef={gridRef}
        grid={grid}
        sets={sets}
        group={group}
        theme={theme}
        tabStopIndex={
          state.focusedIndex === null ? FIRST_ITEM_INDEX : state.focusedIndex
        }
        selectedIcon={selectedIcon}
        status={status.kind === "ready" ? null : statusView}
        attribution={
          activeCatalog === null ? null : (
            <p className="py-3 text-2xs text-faint">
              {t("attribution", {
                group,
                catalog: activeCatalog.name,
                license: activeCatalog.license.title,
              })}
              <a
                href={activeCatalog.homepage}
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:text-subtle hover:underline"
              >
                {new URL(activeCatalog.homepage).host}
              </a>
            </p>
          )
        }
        onInsert={handleInsert}
        onClose={onClose}
        onFocusIndex={(index) => dispatch({ kind: "focus-moved", index })}
        onHover={setHoveredItem}
        onGridKeyDown={handleGridKeyDown}
        onSeeAll={handleSelectCatalog}
        onLeave={() => dispatch({ kind: "focus-moved", index: null })}
      />
      <PickerFooter
        activeItem={activeItem}
        sets={sets}
        theme={theme}
        summary={describeFooter()}
      />
      <p className="sr-only" aria-live="polite">
        {search.kind === "ready"
          ? t("results", { total: catalogTotal(groups) })
          : ""}
      </p>
    </div>
  );
}
