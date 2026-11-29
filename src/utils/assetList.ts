import {
  ASSET_FILE_TYPES,
  ASSET_IDS_MAX,
  ASSET_SORTS,
  ASSET_USAGE_FILTERS,
  isObjectIdString,
  type AssetListPage,
  type AssetSort,
  type AssetSummary,
  type AssetUsageFilter,
  type KnownAssetFileType,
  type RawQuery,
  type RawQueryValue,
} from "./assets";
import { formatBytes } from "./format-bytes";
import { normalizeSearchText } from "./projectList";

export const ASSET_LIST_VIEWS = ["grid", "list"] as const;
export type AssetListView = (typeof ASSET_LIST_VIEWS)[number];

export interface AssetListFilters {
  readonly q: string;
  readonly projectId: string | null;
  readonly type: KnownAssetFileType | null;
  readonly uploadedBy: string | null;
  readonly usage: AssetUsageFilter;
  readonly sort: AssetSort;
  readonly view: AssetListView;
}

export interface AssetServerFilters {
  readonly projectId: string | null;
  readonly type: KnownAssetFileType | null;
  readonly uploadedBy: string | null;
  readonly usage: AssetUsageFilter;
  readonly sort: AssetSort;
}

export interface AssetSelection {
  readonly ids: readonly string[];
  readonly anchorId: string | null;
}

export type AssetSelectionEvent =
  | { readonly kind: "toggle"; readonly id: string }
  | {
      readonly kind: "select-range";
      readonly id: string;
      readonly orderedIds: readonly string[];
    }
  | { readonly kind: "select-all"; readonly ids: readonly string[] }
  | { readonly kind: "replace"; readonly ids: readonly string[] }
  | { readonly kind: "clear" };

export type OrganizationAssetLookup =
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "not-found" }
  | { readonly kind: "found"; readonly asset: AssetSummary };

export type FetchedAsset =
  | { readonly kind: "found"; readonly asset: AssetSummary }
  | { readonly kind: "not-found" };

export interface AssetTotals {
  readonly count: number;
  readonly bytes: number;
}

export const DEFAULT_ASSET_LIST_FILTERS: AssetListFilters = {
  q: "",
  projectId: null,
  type: null,
  uploadedBy: null,
  usage: "all",
  sort: "newest",
  view: "grid",
};

export const EMPTY_ASSET_SELECTION: AssetSelection = {
  ids: [],
  anchorId: null,
};

export const ASSET_TYPE_LABELS: Readonly<Record<KnownAssetFileType, string>> = {
  png: "PNG",
  jpeg: "JPG",
  webp: "WebP",
  gif: "GIF",
};

export const ASSET_USAGE_LABELS: Readonly<Record<AssetUsageFilter, string>> = {
  all: "All",
  used: "In use",
  unused: "Not used",
};

export const ASSET_SORT_LABELS: Readonly<Record<AssetSort, string>> = {
  newest: "Newest",
  oldest: "Oldest",
  name: "Name A-Z",
  largest: "Largest",
};

export const ASSET_SORT_OPTIONS: readonly {
  readonly value: AssetSort;
  readonly label: string;
}[] = ASSET_SORTS.map((value) => ({ value, label: ASSET_SORT_LABELS[value] }));

export interface AssetPages {
  readonly pages: readonly AssetListPage[];
}

type AssetSortFields = Pick<
  AssetSummary,
  "_id" | "name" | "sizeBytes" | "createdAt"
>;

type AssetComparator = (a: AssetSortFields, b: AssetSortFields) => number;

const byNewest: AssetComparator = (a, b) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt);

const byId: AssetComparator = (a, b) => a._id.localeCompare(b._id);

const SORT_COMPARATORS: Readonly<Record<AssetSort, AssetComparator>> = {
  newest: byNewest,
  oldest: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  name: (a, b) => a.name.localeCompare(b.name),
  largest: (a, b) => b.sizeBytes - a.sizeBytes,
};

function withTieBreak(primary: AssetComparator): AssetComparator {
  return (a, b) => primary(a, b) || byNewest(a, b) || byId(a, b);
}

export function isAssetSort(value: string): value is AssetSort {
  return ASSET_SORTS.some((sort) => sort === value);
}

export function filterAssets<Asset extends Pick<AssetSummary, "name">>(
  assets: readonly Asset[],
  query: string,
): readonly Asset[] {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery === "") return assets;
  return assets.filter((asset) =>
    normalizeSearchText(asset.name).includes(normalizedQuery),
  );
}

export function sortAssets<Asset extends AssetSortFields>(
  assets: readonly Asset[],
  sort: AssetSort,
): readonly Asset[] {
  return assets.toSorted(withTieBreak(SORT_COMPARATORS[sort]));
}

export function mergeAssetPages(
  pages: readonly AssetListPage[],
): readonly AssetSummary[] {
  return pages
    .flatMap((page) => page.items)
    .filter(
      (asset, index, all) =>
        all.findIndex((candidate) => candidate._id === asset._id) === index,
    );
}

export function prependAssetToPages<Data extends AssetPages>(
  data: Data,
  asset: AssetSummary,
): Data {
  const [first, ...rest] = data.pages;
  if (first === undefined) return data;
  const withoutAsset = (page: AssetListPage): AssetListPage => ({
    ...page,
    items: page.items.filter((item) => item._id !== asset._id),
  });
  const firstPage = withoutAsset(first);
  return {
    ...data,
    pages: [
      {
        ...firstPage,
        items: [asset, ...firstPage.items],
        total: first.total + 1,
        totalBytes: first.totalBytes + asset.sizeBytes,
      },
      ...rest.map(withoutAsset),
    ],
  };
}

export function removeAssetsFromPages<Data extends AssetPages>(
  data: Data,
  assetIds: readonly string[],
): Data {
  if (assetIds.length === 0) return data;
  const removed = mergeAssetPages(data.pages).filter((item) =>
    assetIds.includes(item._id),
  );
  const removedBytes = removed.reduce((sum, item) => sum + item.sizeBytes, 0);
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => !assetIds.includes(item._id)),
      total: Math.max(0, page.total - removed.length),
      totalBytes: Math.max(0, page.totalBytes - removedBytes),
    })),
  };
}

export function uniqueIds(ids: readonly string[]): readonly string[] {
  return ids.filter((id, index) => ids.indexOf(id) === index);
}

export function toAssetIdBatches(
  assetIds: readonly string[],
): readonly (readonly string[])[] {
  const unique = uniqueIds(assetIds);
  return Array.from(
    { length: Math.ceil(unique.length / ASSET_IDS_MAX) },
    (_, index) =>
      unique.slice(index * ASSET_IDS_MAX, (index + 1) * ASSET_IDS_MAX),
  );
}

export type AssetListStatus =
  | "loading"
  | "error"
  | "empty"
  | "searching"
  | "no-results"
  | "data";

export function resolveAssetListStatus(input: {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly loadedCount: number;
  readonly visibleCount: number;
  readonly hasMorePages: boolean;
}): AssetListStatus {
  if (input.isPending) return "loading";
  if (input.isError && input.loadedCount === 0) return "error";
  if (input.loadedCount === 0) return "empty";
  if (input.visibleCount === 0) {
    return input.hasMorePages ? "searching" : "no-results";
  }
  return "data";
}

export type OrganizationGate = "loading" | "error" | "not-found" | "ready";

function readOnlyValue(value: RawQueryValue): string | null {
  return typeof value === "string" ? value : null;
}

function readChoice<Choice extends string>(
  value: RawQueryValue,
  choices: readonly Choice[],
  fallback: Choice,
): Choice {
  const raw = readOnlyValue(value);
  const match = choices.find((choice) => choice === raw);
  return match === undefined ? fallback : match;
}

function readObjectId(value: RawQueryValue): string | null {
  const raw = readOnlyValue(value);
  return isObjectIdString(raw) ? raw : null;
}

function readFileType(value: RawQueryValue): KnownAssetFileType | null {
  const raw = readOnlyValue(value);
  const match = ASSET_FILE_TYPES.find((fileType) => fileType === raw);
  return match === undefined ? null : match;
}

export function parseAssetListUrl(query: RawQuery): AssetListFilters {
  const q = readOnlyValue(query.q);
  return {
    q: q === null ? DEFAULT_ASSET_LIST_FILTERS.q : q,
    projectId: readObjectId(query.project),
    type: readFileType(query.type),
    uploadedBy: readObjectId(query.by),
    usage: readChoice(
      query.usage,
      ASSET_USAGE_FILTERS,
      DEFAULT_ASSET_LIST_FILTERS.usage,
    ),
    sort: readChoice(query.sort, ASSET_SORTS, DEFAULT_ASSET_LIST_FILTERS.sort),
    view: readChoice(
      query.view,
      ASSET_LIST_VIEWS,
      DEFAULT_ASSET_LIST_FILTERS.view,
    ),
  };
}

export function buildAssetListUrl(
  filters: AssetListFilters,
): Readonly<Record<string, string>> {
  const entries: readonly (readonly [string, string | null])[] = [
    ["q", filters.q.trim() === "" ? null : filters.q],
    ["project", filters.projectId],
    ["type", filters.type],
    ["by", filters.uploadedBy],
    [
      "usage",
      filters.usage === DEFAULT_ASSET_LIST_FILTERS.usage ? null : filters.usage,
    ],
    [
      "sort",
      filters.sort === DEFAULT_ASSET_LIST_FILTERS.sort ? null : filters.sort,
    ],
    [
      "view",
      filters.view === DEFAULT_ASSET_LIST_FILTERS.view ? null : filters.view,
    ],
  ];
  return Object.fromEntries(
    entries.flatMap(([key, value]) => (value === null ? [] : [[key, value]])),
  );
}

export function readAssetIdParam(value: RawQueryValue): string | null {
  return readObjectId(value);
}

export function hasActiveAssetFilters(filters: AssetListFilters): boolean {
  return (
    filters.q.trim() !== "" ||
    filters.projectId !== null ||
    filters.type !== null ||
    filters.uploadedBy !== null ||
    filters.usage !== DEFAULT_ASSET_LIST_FILTERS.usage
  );
}

export function clearAssetFilters(filters: AssetListFilters): AssetListFilters {
  return {
    ...DEFAULT_ASSET_LIST_FILTERS,
    sort: filters.sort,
    view: filters.view,
  };
}

export function toAssetServerFilters(
  filters: AssetListFilters,
): AssetServerFilters {
  return {
    projectId: filters.projectId,
    type: filters.type,
    uploadedBy: filters.uploadedBy,
    usage: filters.usage,
    sort: filters.sort,
  };
}

function toggleAssetId(state: AssetSelection, id: string): AssetSelection {
  return {
    ids: state.ids.includes(id)
      ? state.ids.filter((selectedId) => selectedId !== id)
      : [...state.ids, id],
    anchorId: id,
  };
}

function selectAssetRange(
  state: AssetSelection,
  id: string,
  orderedIds: readonly string[],
): AssetSelection {
  const anchorIndex =
    state.anchorId === null ? -1 : orderedIds.indexOf(state.anchorId);
  const targetIndex = orderedIds.indexOf(id);
  if (anchorIndex === -1 || targetIndex === -1) return toggleAssetId(state, id);
  const range = orderedIds.slice(
    Math.min(anchorIndex, targetIndex),
    Math.max(anchorIndex, targetIndex) + 1,
  );
  return { ids: uniqueIds([...state.ids, ...range]), anchorId: id };
}

export function assetSelectionReducer(
  state: AssetSelection,
  event: AssetSelectionEvent,
): AssetSelection {
  if (event.kind === "toggle") return toggleAssetId(state, event.id);
  if (event.kind === "select-range") {
    return selectAssetRange(state, event.id, event.orderedIds);
  }
  if (event.kind === "select-all") {
    return { ...state, ids: uniqueIds([...state.ids, ...event.ids]) };
  }
  if (event.kind === "replace") {
    return { ids: uniqueIds(event.ids), anchorId: null };
  }
  return EMPTY_ASSET_SELECTION;
}

export function keepVisibleSelection(
  selectedIds: readonly string[],
  visibleIds: readonly string[],
): readonly string[] {
  return selectedIds.filter((id) => visibleIds.includes(id));
}

export function resolveOrganizationGate(input: {
  readonly isReady: boolean;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly isFound: boolean;
}): OrganizationGate {
  if (!input.isReady || input.isPending) return "loading";
  if (input.isFound) return "ready";
  return input.isError ? "error" : "not-found";
}

export function resolveOrganizationAssetsStatus(input: {
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly loadedCount: number;
  readonly visibleCount: number;
  readonly hasMorePages: boolean;
  readonly hasFilters: boolean;
}): AssetListStatus {
  const status = resolveAssetListStatus(input);
  return status === "empty" && input.hasFilters ? "no-results" : status;
}

export function resolveAssetTotals(input: {
  readonly pages: readonly AssetListPage[];
  readonly visibleAssets: readonly Pick<AssetSummary, "sizeBytes">[];
  readonly query: string;
}): AssetTotals | null {
  const [first] = input.pages;
  if (first === undefined) return null;
  if (normalizeSearchText(input.query) === "") {
    return { count: first.total, bytes: first.totalBytes };
  }
  return {
    count: input.visibleAssets.length,
    bytes: input.visibleAssets.reduce((sum, item) => sum + item.sizeBytes, 0),
  };
}

export function formatAssetTotals(totals: AssetTotals): string {
  const noun = totals.count === 1 ? "asset" : "assets";
  return `${totals.count} ${noun} · ${formatBytes(totals.bytes)}`;
}

export function resolveOrganizationAssetLookup(input: {
  readonly fetched: FetchedAsset | null;
  readonly isError: boolean;
  readonly projectIds: readonly string[] | null;
}): OrganizationAssetLookup {
  if (input.isError) return { kind: "error" };
  if (input.fetched === null) return { kind: "loading" };
  if (input.fetched.kind === "not-found") return { kind: "not-found" };
  if (input.projectIds === null) return { kind: "loading" };
  return input.projectIds.includes(input.fetched.asset.project._id)
    ? input.fetched
    : { kind: "not-found" };
}

export function formatAssetType(
  asset: Pick<AssetSummary, "fileType" | "mimeType">,
): string {
  return asset.fileType === "other"
    ? asset.mimeType
    : ASSET_TYPE_LABELS[asset.fileType];
}

export function isRangeSelection(nativeEvent: Event): boolean {
  return nativeEvent instanceof MouseEvent && nativeEvent.shiftKey;
}
