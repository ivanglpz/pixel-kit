import { useState } from "react";
import { FONT_CATALOG } from "../core/fonts/font-catalog.data";
import { searchFonts } from "../core/fonts/search-fonts";
import {
  FONT_CATEGORIES,
  type FontCatalogEntry,
  type FontCategory,
} from "../core/fonts/types";

export interface FontSearch {
  readonly text: string;
  readonly category: FontCategory | null;
  readonly results: readonly FontCatalogEntry[];
  readonly categories: readonly FontCategory[];
  readonly setText: (text: string) => void;
  readonly setCategory: (category: FontCategory | null) => void;
}

const CATALOG: readonly FontCatalogEntry[] = FONT_CATALOG;

const AVAILABLE_CATEGORIES: readonly FontCategory[] = FONT_CATEGORIES.filter(
  (category) => CATALOG.some((entry) => entry.category === category),
);

export function useFontSearch(): FontSearch {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<FontCategory | null>(null);

  const results = searchFonts({
    query: text,
    category,
    limit: CATALOG.length,
  });

  return {
    text,
    category,
    results,
    categories: AVAILABLE_CATEGORIES,
    setText,
    setCategory,
  };
}
