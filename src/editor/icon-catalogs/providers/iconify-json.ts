import { getIconData } from "@iconify/utils/lib/icon-set/get-icon";
import { iconToSVG } from "@iconify/utils/lib/svg/build";
import { iconToHTML } from "@iconify/utils/lib/svg/html";
import { svgToData } from "@iconify/utils/lib/svg/url";
import { isRecord } from "../../core/schema";
import { resolveSvgSize, type SvgSize } from "../../utils/sanitize-svg";
import type { IconProvider, IconVariant } from "../types";

export type IconifySet = Parameters<typeof getIconData>[0];

const CURRENT_COLOR = /currentColor/g;
export const ICONIFY_VARIANTS: readonly IconVariant[] = ["default"];
const NATURAL_SIZE = { height: "auto" } as const;

function isIconifySet(value: unknown): value is IconifySet {
  if (!isRecord(value)) return false;
  if (typeof value.prefix !== "string" || !isRecord(value.icons)) return false;
  return value.aliases === undefined || isRecord(value.aliases);
}

export function readIconifySet(raw: unknown): IconifySet | null {
  const data = isRecord(raw) && "default" in raw ? raw.default : raw;
  return isIconifySet(data) ? data : null;
}

export interface IconifySvgSource extends SvgSize {
  readonly markup: string;
}

export function buildIconifySvgSource(
  set: IconifySet,
  name: string,
): IconifySvgSource | null {
  const icon = getIconData(set, name);
  if (icon === null) return null;
  const { attributes, body } = iconToSVG(icon, NATURAL_SIZE);
  const size = resolveSvgSize({
    width: attributes.width === undefined ? null : attributes.width,
    height: attributes.height === undefined ? null : attributes.height,
    viewBox: attributes.viewBox,
  });
  return { ...size, markup: iconToHTML(body, attributes) };
}

export function buildIconifySvg(set: IconifySet, name: string): string | null {
  const source = buildIconifySvgSource(set, name);
  return source === null ? null : source.markup;
}

export function iconifyPreviewDataUrl(
  set: IconifySet,
  name: string,
  glyphColor: string,
): string | null {
  const svg = buildIconifySvg(set, name);
  return svg === null
    ? null
    : svgToData(svg.replace(CURRENT_COLOR, glyphColor));
}

export const iconifyJsonProvider: IconProvider<IconifySet> = {
  id: "iconify-json",
  read: readIconifySet,
  titleOf: (_set, name) => name,
  variantsOf: () => ICONIFY_VARIANTS,
  buildSvg: (set, name) => buildIconifySvg(set, name),
  previewDataUrl: (set, name, _variant, glyphColor) =>
    iconifyPreviewDataUrl(set, name, glyphColor),
};
