import {
  resolveSvgSize,
  sanitizeSvgMarkup,
  type SanitizedSvg,
} from "../utils/sanitize-svg";
import { findCatalog, ICON_CATALOGS } from "./catalog-lookup";
import { iconifyJsonProvider, type IconifySet } from "./providers/iconify-json";
import { pickSvglVariant, svglProvider, type SvglData } from "./providers/svgl";
import type {
  CatalogFilter,
  IconCatalog,
  IconCatalogGroup,
  IconLicense,
  IconVariant,
  PreviewTheme,
} from "./types";

export const ALLOWED_LICENSES = [
  "MIT",
  "ISC",
  "Apache-2.0",
  "CC0-1.0",
] as const;
export const TRADEMARK_ONLY_LICENSE = "NOASSERTION";

export type LoadedIconSet =
  | {
      readonly kind: "iconify-json";
      readonly catalogId: string;
      readonly data: IconifySet;
    }
  | {
      readonly kind: "svgl";
      readonly catalogId: string;
      readonly data: SvglData;
    };

export function isLicenseAllowed(license: IconLicense): boolean {
  if (license.spdx === TRADEMARK_ONLY_LICENSE) return license.isTrademark;
  return ALLOWED_LICENSES.some((allowed) => allowed === license.spdx);
}

export function catalogsInGroup(
  group: IconCatalogGroup,
): readonly IconCatalog[] {
  return ICON_CATALOGS.filter((catalog) => catalog.group === group);
}

export function catalogsFor(filter: CatalogFilter): readonly IconCatalog[] {
  if (filter.kind === "all") return catalogsInGroup(filter.group);
  const catalog = findCatalog(filter.catalogId);
  return catalog === null ? [] : [catalog];
}

export function filterGroup(filter: CatalogFilter): IconCatalogGroup | null {
  if (filter.kind === "all") return filter.group;
  return findCatalog(filter.catalogId)?.group ?? null;
}

export function readLoadedSet(
  catalog: IconCatalog,
  raw: unknown,
): LoadedIconSet | null {
  switch (catalog.providerId) {
    case "svgl": {
      const data = svglProvider.read(raw);
      return data === null
        ? null
        : { kind: "svgl", catalogId: catalog.id, data };
    }
    case "iconify-json": {
      const data = iconifyJsonProvider.read(raw);
      return data === null
        ? null
        : { kind: "iconify-json", catalogId: catalog.id, data };
    }
  }
}

export async function loadIconSet(
  catalog: IconCatalog,
): Promise<LoadedIconSet> {
  const set = readLoadedSet(catalog, await catalog.load());
  if (set === null) {
    throw new Error(`The ${catalog.name} icon set has an unknown format`);
  }
  return set;
}

export function iconTitle(set: LoadedIconSet, name: string): string {
  return set.kind === "svgl"
    ? svglProvider.titleOf(set.data, name)
    : iconifyJsonProvider.titleOf(set.data, name);
}

export function iconVariants(
  set: LoadedIconSet,
  name: string,
): readonly IconVariant[] {
  return set.kind === "svgl"
    ? svglProvider.variantsOf(set.data, name)
    : iconifyJsonProvider.variantsOf(set.data, name);
}

export function themeVariant(
  set: LoadedIconSet,
  name: string,
  theme: PreviewTheme,
): IconVariant | null {
  if (set.kind === "iconify-json") return "default";
  const logo = set.data.byId.get(name);
  return logo === undefined ? null : pickSvglVariant(logo, theme);
}

export function iconPreviewUrl(
  set: LoadedIconSet,
  name: string,
  variant: IconVariant,
  glyphColor: string,
): string | null {
  return set.kind === "svgl"
    ? svglProvider.previewDataUrl(set.data, name, variant, glyphColor)
    : iconifyJsonProvider.previewDataUrl(set.data, name, variant, glyphColor);
}

function buildRawIconSvg(
  set: LoadedIconSet,
  name: string,
  variant: IconVariant,
): string | null {
  return set.kind === "svgl"
    ? svglProvider.buildSvg(set.data, name, variant)
    : iconifyJsonProvider.buildSvg(set.data, name, variant);
}

export function buildSanitizedIconSvg(
  set: LoadedIconSet,
  name: string,
  variant: IconVariant,
): SanitizedSvg | null {
  const svg = buildRawIconSvg(set, name, variant);
  return svg === null ? null : sanitizeSvgMarkup(svg, resolveSvgSize);
}
