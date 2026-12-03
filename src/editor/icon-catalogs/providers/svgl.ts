import { svgToData } from "@iconify/utils/lib/svg/url";
import { isRecord } from "../../core/schema";
import {
  ICON_VARIANTS,
  isIconVariant,
  type IconProvider,
  type IconVariant,
  type PreviewTheme,
} from "../types";

export interface SvglVariant {
  readonly kind: IconVariant;
  readonly svg: string;
}

export interface SvglLogo {
  readonly id: string;
  readonly title: string;
  readonly categories: readonly string[];
  readonly url: string | null;
  readonly variants: readonly SvglVariant[];
}

export interface SvglSource {
  readonly repo: string;
  readonly commit: string;
  readonly notice: string;
}

export interface SvglData {
  readonly source: SvglSource;
  readonly logos: readonly SvglLogo[];
  readonly byId: ReadonlyMap<string, SvglLogo>;
}

const CURRENT_COLOR = /currentColor/g;
const VARIANT_PREFERENCE: Readonly<
  Record<PreviewTheme, readonly IconVariant[]>
> = {
  light: ["light", "default", "dark"],
  dark: ["dark", "default", "light"],
};

function readVariant(value: unknown): SvglVariant | null {
  if (!isRecord(value)) return null;
  const { kind, svg } = value;
  if (!isIconVariant(kind) || typeof svg !== "string") return null;
  return { kind, svg };
}

function variantRank(variant: SvglVariant): number {
  return ICON_VARIANTS.indexOf(variant.kind);
}

function readLogo(value: unknown): SvglLogo | null {
  if (!isRecord(value)) return null;
  const { id, title, categories, url, variants } = value;
  if (typeof id !== "string" || typeof title !== "string" || title === "") {
    return null;
  }
  if (!Array.isArray(variants)) return null;
  const readVariants = variants
    .flatMap((variant: unknown) => {
      const read = readVariant(variant);
      return read === null ? [] : [read];
    })
    .toSorted((a, b) => variantRank(a) - variantRank(b));
  if (readVariants.length === 0) return null;
  return {
    id,
    title,
    categories: Array.isArray(categories)
      ? categories.filter(
          (category: unknown): category is string =>
            typeof category === "string",
        )
      : [],
    url: typeof url === "string" ? url : null,
    variants: readVariants,
  };
}

function readSource(value: unknown): SvglSource | null {
  if (!isRecord(value)) return null;
  const { repo, commit, notice } = value;
  if (
    typeof repo !== "string" ||
    typeof commit !== "string" ||
    typeof notice !== "string"
  ) {
    return null;
  }
  return { repo, commit, notice };
}

export function readSvglData(raw: unknown): SvglData | null {
  const json = isRecord(raw) && "default" in raw ? raw.default : raw;
  if (!isRecord(json) || !Array.isArray(json.logos)) return null;
  const source = readSource(json.source);
  if (source === null) return null;
  const logos = json.logos.flatMap((value: unknown) => {
    const logo = readLogo(value);
    return logo === null ? [] : [logo];
  });
  return {
    source,
    logos,
    byId: new Map(logos.map((logo) => [logo.id, logo])),
  };
}

export function pickSvglVariant(
  logo: SvglLogo,
  theme: PreviewTheme,
): IconVariant {
  const kinds = logo.variants.map((variant) => variant.kind);
  const preferred = VARIANT_PREFERENCE[theme].find((kind) =>
    kinds.includes(kind),
  );
  return preferred ?? kinds[0] ?? "default";
}

export function buildSvglSvg(
  data: SvglData,
  name: string,
  variant: IconVariant,
): string | null {
  const logo = data.byId.get(name);
  if (logo === undefined) return null;
  const match = logo.variants.find((candidate) => candidate.kind === variant);
  return match === undefined ? null : match.svg;
}

export const svglProvider: IconProvider<SvglData> = {
  id: "svgl",
  read: readSvglData,
  titleOf: (data, name) => data.byId.get(name)?.title ?? name,
  variantsOf: (data, name) =>
    data.byId.get(name)?.variants.map((variant) => variant.kind) ?? [],
  buildSvg: buildSvglSvg,
  previewDataUrl: (data, name, variant, glyphColor) => {
    const svg = buildSvglSvg(data, name, variant);
    return svg === null
      ? null
      : svgToData(svg.replace(CURRENT_COLOR, glyphColor));
  },
};
