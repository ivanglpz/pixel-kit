import {
  ASSET_IDS_MAX,
  ASSET_SORTS,
  type AssetListPage,
  type AssetSort,
  type AssetSummary,
} from "./assets";
import { normalizeSearchText } from "./projectList";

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
