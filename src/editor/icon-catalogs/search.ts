import { isRecord } from "../core/schema";
import { catalogsFor } from "./registry";
import type {
  CatalogFilter,
  IconIndex,
  IconIndexEntry,
  IconSearchGroup,
} from "./types";

const CAMEL_BOUNDARY = /([a-z0-9])([A-Z])/g;
const SEPARATORS = /[\s_]+/g;
const REPEATED_DASHES = /-{2,}/g;
const EDGE_DASHES = /^-+|-+$/g;

const MATCH_RANKS = { exact: 0, prefix: 1, contains: 2 } as const;
type MatchRank = (typeof MATCH_RANKS)[keyof typeof MATCH_RANKS];

interface RankedName {
  readonly name: string;
  readonly rank: MatchRank;
}

export function normalizeQuery(text: string): string | null {
  const normalized = text
    .trim()
    .replace(CAMEL_BOUNDARY, "$1-$2")
    .toLowerCase()
    .replace(SEPARATORS, "-")
    .replace(REPEATED_DASHES, "-")
    .replace(EDGE_DASHES, "");
  return normalized === "" ? null : normalized;
}

function readEntry(value: unknown): IconIndexEntry | null {
  if (!isRecord(value)) return null;
  const { id, version, total, names } = value;
  if (
    typeof id !== "string" ||
    typeof version !== "string" ||
    typeof total !== "number" ||
    !Array.isArray(names) ||
    !names.every((name: unknown) => typeof name === "string")
  ) {
    return null;
  }
  return { id, version, total, names };
}

export function readIconIndex(raw: unknown): IconIndex | null {
  const json = isRecord(raw) && "default" in raw ? raw.default : raw;
  if (!isRecord(json) || !Array.isArray(json.catalogs)) return null;
  const catalogs = json.catalogs.flatMap((value: unknown) => {
    const entry = readEntry(value);
    return entry === null ? [] : [entry];
  });
  return { catalogs };
}

function rankName(name: string, query: string): MatchRank | null {
  if (name === query) return MATCH_RANKS.exact;
  if (name.startsWith(query)) return MATCH_RANKS.prefix;
  return name.includes(query) ? MATCH_RANKS.contains : null;
}

function compareRanked(a: RankedName, b: RankedName): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
}

function matchNames(
  names: readonly string[],
  query: string | null,
): readonly string[] {
  if (query === null) return names;
  return names
    .flatMap((name) => {
      const rank = rankName(name, query);
      return rank === null ? [] : [{ name, rank }];
    })
    .toSorted(compareRanked)
    .map((ranked) => ranked.name);
}

export function searchIconIndex(
  index: IconIndex,
  text: string,
  filter: CatalogFilter,
  limit: number | null,
): readonly IconSearchGroup[] {
  const query = normalizeQuery(text);
  return catalogsFor(filter).flatMap((catalog) => {
    const entry = index.catalogs.find(
      (candidate) => candidate.id === catalog.id,
    );
    if (entry === undefined) return [];
    const matches = matchNames(entry.names, query);
    if (matches.length === 0) return [];
    return [
      {
        catalogId: catalog.id,
        total: matches.length,
        names: limit === null ? matches : matches.slice(0, limit),
      },
    ];
  });
}
