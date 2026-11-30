import type {
  IconCatalogGroup,
  IconVariant,
  PreviewTheme,
} from "@/editor/icon-catalogs/types";

export const ICON_SEARCH_DEBOUNCE_MS = 150;
export const GROUP_PREVIEW_LIMIT = 32;
export const ICON_GRID_GAP = 4;
export const ICON_GRID_OVERSCAN = 4;

export interface IconCellSize {
  readonly width: number;
  readonly height: number;
}

export const ICON_CELL_SIZES: Readonly<Record<IconCatalogGroup, IconCellSize>> =
  {
    icons: { width: 36, height: 36 },
    logos: { width: 80, height: 72 },
  };

export const PREVIEW_GLYPH_COLORS: Readonly<Record<PreviewTheme, string>> = {
  light: "black",
  dark: "white",
};

export const ICON_GRID_SKELETON_ROWS = 5;

export const BACKDROP_VARIANTS: Readonly<
  Record<PreviewTheme, readonly IconVariant[]>
> = {
  light: ["dark", "wordmark-dark"],
  dark: ["light", "wordmark-light"],
};
