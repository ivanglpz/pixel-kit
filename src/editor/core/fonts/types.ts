import type { FONT_ALIASES, FONT_CATALOG } from "./font-catalog.data";

export const FONT_CATEGORIES = [
  "sans",
  "serif",
  "display",
  "rounded",
  "mono",
  "handwriting",
  "pixel",
] as const;
export type FontCategory = (typeof FONT_CATEGORIES)[number];

export const FONT_LICENSES = ["OFL-1.1", "Apache-2.0"] as const;
export type FontLicense = (typeof FONT_LICENSES)[number];

export interface FontCatalogEntry {
  readonly id: string;
  readonly family: string;
  readonly category: FontCategory;
  readonly weights: readonly number[];
  readonly license: FontLicense;
  readonly version: string;
}

export interface FontAlias {
  readonly family: string;
  readonly target: string;
}

export type CatalogFontFamily =
  | (typeof FONT_CATALOG)[number]["family"]
  | (typeof FONT_ALIASES)[number]["family"];

export interface FontFaceRequest {
  readonly family: string;
  readonly weight: number;
}

export type ResolvedFontFace =
  | {
      readonly kind: "catalog";
      readonly family: string;
      readonly entry: FontCatalogEntry;
      readonly weight: number;
      readonly url: string;
    }
  | { readonly kind: "unknown"; readonly family: string };

export interface FontSearchInput {
  readonly query: string | null;
  readonly category: FontCategory | null;
  readonly limit: number;
}
