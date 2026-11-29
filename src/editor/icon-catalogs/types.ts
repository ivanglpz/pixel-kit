export const ICON_CATALOG_GROUPS = ["icons", "logos"] as const;
export type IconCatalogGroup = (typeof ICON_CATALOG_GROUPS)[number];

export const ICON_VARIANTS = [
  "default",
  "light",
  "dark",
  "wordmark",
  "wordmark-light",
  "wordmark-dark",
] as const;
export type IconVariant = (typeof ICON_VARIANTS)[number];

export function isIconVariant(value: unknown): value is IconVariant {
  return ICON_VARIANTS.some((variant) => variant === value);
}

export const ICON_PROVIDER_IDS = ["iconify-json", "svgl"] as const;
export type IconProviderId = (typeof ICON_PROVIDER_IDS)[number];

export const PREVIEW_THEMES = ["light", "dark"] as const;
export type PreviewTheme = (typeof PREVIEW_THEMES)[number];

export interface IconLicense {
  readonly spdx: string;
  readonly title: string;
  readonly url: string;
  readonly isTrademark: boolean;
}

export interface IconRef {
  readonly catalogId: string;
  readonly name: string;
  readonly variant: IconVariant;
}

export interface IconProvider<TData> {
  readonly id: IconProviderId;
  readonly read: (raw: unknown) => TData | null;
  readonly titleOf: (data: TData, name: string) => string;
  readonly variantsOf: (data: TData, name: string) => readonly IconVariant[];
  readonly buildSvg: (
    data: TData,
    name: string,
    variant: IconVariant,
  ) => string | null;
  readonly previewDataUrl: (
    data: TData,
    name: string,
    variant: IconVariant,
    glyphColor: string,
  ) => string | null;
}

export interface IconCatalog {
  readonly id: string;
  readonly name: string;
  readonly group: IconCatalogGroup;
  readonly providerId: IconProviderId;
  readonly license: IconLicense;
  readonly homepage: string;
  readonly size: "regular" | "heavy";
  readonly load: () => Promise<unknown>;
}

export type CatalogFilter =
  | { readonly kind: "all"; readonly group: IconCatalogGroup }
  | { readonly kind: "catalog"; readonly catalogId: string };

export interface IconIndexEntry {
  readonly id: string;
  readonly version: string;
  readonly total: number;
  readonly names: readonly string[];
}

export interface IconIndex {
  readonly catalogs: readonly IconIndexEntry[];
}

export interface IconSearchGroup {
  readonly catalogId: string;
  readonly total: number;
  readonly names: readonly string[];
}
