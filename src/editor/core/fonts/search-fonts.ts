import { FONT_CATALOG } from "./font-catalog.data";
import type { FontCatalogEntry, FontSearchInput } from "./types";

const CATALOG: readonly FontCatalogEntry[] = FONT_CATALOG;

const MATCH_RANK = {
  FamilyPrefix: 0,
  WordPrefix: 1,
  Category: 2,
} as const;

type MatchRank = (typeof MATCH_RANK)[keyof typeof MATCH_RANK];

interface RankedEntry {
  readonly entry: FontCatalogEntry;
  readonly rank: MatchRank;
}

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function matchRank(entry: FontCatalogEntry, query: string): MatchRank | null {
  const family = entry.family.toLowerCase();
  if (family.startsWith(query)) return MATCH_RANK.FamilyPrefix;
  if (family.split(/\s+/).some((word) => word.startsWith(query))) {
    return MATCH_RANK.WordPrefix;
  }
  if (entry.category.startsWith(query)) return MATCH_RANK.Category;
  return null;
}

function byFamily(a: FontCatalogEntry, b: FontCatalogEntry): number {
  return a.family.localeCompare(b.family);
}

function rankEntries(
  entries: readonly FontCatalogEntry[],
  query: string,
): readonly FontCatalogEntry[] {
  return entries
    .flatMap((entry): readonly RankedEntry[] => {
      const rank = matchRank(entry, query);
      return rank === null ? [] : [{ entry, rank }];
    })
    .toSorted((a, b) => a.rank - b.rank || byFamily(a.entry, b.entry))
    .map(({ entry }) => entry);
}

export function searchFonts({
  query,
  category,
  limit,
}: FontSearchInput): readonly FontCatalogEntry[] {
  const inCategory =
    category === null
      ? CATALOG
      : CATALOG.filter((entry) => entry.category === category);
  const normalized = query === null ? "" : normalize(query);
  const matches =
    normalized === ""
      ? inCategory.toSorted(byFamily)
      : rankEntries(inCategory, normalized);
  return matches.slice(0, Math.max(0, limit));
}
