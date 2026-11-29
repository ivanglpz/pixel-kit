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
} from "../../constants/icon-picker";
import {
  useIconSearch,
  type IconSearchResult,
} from "../../hooks/useIconSearch";
import { useIconSets, type IconSetState } from "../../hooks/useIconSets";
import { useInsertIcon, type IconPickHandler } from "../../hooks/useInsertIcon";
import { usePreviewTheme } from "../../hooks/usePreviewTheme";
import { useVirtualGrid } from "../../hooks/useVirtualGrid";
import type { ParsedIconName } from "../../icon-catalogs/icon-name";
import {
  INITIAL_ICON_PICKER_STATE,
  iconPickerReducer,
} from "../../icon-catalogs/picker-state";
import { findCatalog } from "../../icon-catalogs/catalog-lookup";
import {
  catalogsInGroup,
  filterGroup,
  type LoadedIconSet,
} from "../../icon-catalogs/registry";
import type {
  CatalogFilter,
  IconCatalogGroup,
  IconVariant,
} from "../../icon-catalogs/types";
import {
  FilterChips,
  type FilterChipOption,
} from "../../sidebar/primitives/FilterChips";
import { SegmentedControl } from "../../sidebar/primitives/SegmentedControl";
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
} from "../../utils/virtual-grid";
import { IconGrid } from "./IconGrid";
import { PickerFooter } from "./PickerFooter";

interface IconBrowserProps {
  selectedIcon: ParsedIconName | null;
  onPick: IconPickHandler;
  onClose: () => void;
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
const ALL_CATALOGS_LABEL = "All";

const GROUP_OPTIONS = [
  { value: "icons", label: "Icons", icon: null },
  { value: "logos", label: "Logos", icon: null },
] as const;

const GROUP_NOUNS: Readonly<Record<IconCatalogGroup, string>> = {
  icons: "icons",
  logos: "logos",
};

function catalogOptions(
  group: IconCatalogGroup,
): readonly FilterChipOption<string>[] {
  return [
    { id: null, label: ALL_CATALOGS_LABEL },
    ...catalogsInGroup(group).map((catalog) => ({
      id: catalog.id,
      label: catalog.name,
    })),
  ];
}

function formatCount(count: number): string {
  return count.toLocaleString("en-US");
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

function footerSummary(
  search: IconSearchResult,
  filter: CatalogFilter,
  noun: string,
): string {
  if (search.kind === "loading") return `Loading ${noun}…`;
  if (search.kind === "error") return `Couldn't load ${noun}.`;
  const total = formatCount(catalogTotal(search.groups));
  if (filter.kind === "catalog") {
    const catalog = findCatalog(filter.catalogId);
    return catalog === null
      ? `${total} ${noun}`
      : `${total} ${noun} · ${catalog.name}`;
  }
  const catalogCount = search.groups.filter(
    (group) => group.kind === "catalog",
  ).length;
  return `${total} ${noun} in ${catalogCount} catalogs`;
}

function CenteredState({ children }: { children: ReactNode }) {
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
  const noun = GROUP_NOUNS[group];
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
          aria-label={`Loading ${noun}`}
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
          <p>{`Couldn't load the ${noun} index.`}</p>
          <Button variant="outline" size="sm" onClick={status.retry}>
            Retry
          </Button>
        </CenteredState>
      )}
      {status.kind === "set-error" && (
        <CenteredState>
          <p>{`Couldn't load ${status.catalogName} ${noun}.`}</p>
          <Button variant="outline" size="sm" onClick={status.retry}>
            Retry
          </Button>
        </CenteredState>
      )}
      {status.kind === "empty" && (
        <CenteredState>
          <SearchX aria-hidden className="size-5 text-faint" />
          {activeCatalog === null ? (
            <p>{`No results for "${query}". Try English or another word.`}</p>
          ) : (
            <>
              <p>{`No results for "${query}" in ${activeCatalog.name}.`}</p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSelectGroup(activeCatalog.group)}
              >
                Search all catalogs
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
          <h2 className="text-sm font-semibold">Icons and logos</h2>
          <IconButton aria-label="Close" onClick={onClose}>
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
            aria-label="Search icons and logos"
            placeholder="Search icons and logos…"
            className="h-8 pl-8 text-sm"
          />
        </div>
        <SegmentedControl
          aria-label="Type"
          value={group}
          options={GROUP_OPTIONS}
          onChange={handleSelectGroup}
        />
        <FilterChips
          aria-label="Catalog"
          options={catalogOptions(group)}
          activeId={activeCatalog === null ? null : activeCatalog.id}
          onSelect={handleSelectChip}
        />
        {group === "logos" ? (
          <p className="text-2xs text-subtle">
            Logos are trademarks of their owners. Use them according to their
            brand guidelines.
          </p>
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
              {`${activeCatalog.name} ${noun} · ${activeCatalog.license.title} · `}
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
        summary={footerSummary(search, state.filter, noun)}
      />
      <p className="sr-only" aria-live="polite">
        {search.kind === "ready"
          ? `${formatCount(catalogTotal(groups))} results`
          : ""}
      </p>
    </div>
  );
}
