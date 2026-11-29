import { findFontEntry } from "../core/fonts/font-entry";
import {
  canonicalFontWeight,
  FONT_WEIGHT_LABELS,
  fontWeightChoices,
  NUMERIC_FONT_WEIGHTS,
  toFontWeight,
} from "../core/fonts/font-weight";
import { resolveFontFace } from "../core/fonts/resolve-font";
import type { FontCategory, FontFaceRequest } from "../core/fonts/types";
import type { FontWeight } from "../core/types";

export { fontFamilyStack } from "../core/fonts/font-family";
export { cssFontWeight } from "../core/fonts/resolve-font";

export interface FontOption<Value extends string> {
  readonly id: string;
  readonly label: string;
  readonly value: Value;
}

export const FONT_CATEGORY_LABELS: Readonly<Record<FontCategory, string>> = {
  sans: "Sans serif",
  serif: "Serif",
  display: "Display",
  rounded: "Rounded",
  mono: "Monospace",
  handwriting: "Handwriting",
  pixel: "Pixel",
};

export const FONT_PREVIEW_SCALES: Readonly<Record<FontCategory, number>> = {
  sans: 1,
  serif: 1,
  display: 1,
  rounded: 1,
  mono: 1,
  handwriting: 1,
  pixel: 0.7,
};

const PREVIEW_FONT_WEIGHT: FontWeight = "400";

export interface FontWeightSelect {
  readonly options: readonly FontOption<FontWeight>[];
  readonly value: FontWeight | null;
  readonly isDisabled: boolean;
}

function weightOption(value: FontWeight): FontOption<FontWeight> {
  const weight = canonicalFontWeight(value);
  return {
    id: `font-weight-${value}`,
    label: `${FONT_WEIGHT_LABELS[weight]} ${weight}`,
    value,
  };
}

function numericFontWeight(value: FontWeight): FontWeight {
  return toFontWeight(canonicalFontWeight(value)) ?? value;
}

export function fontWeightOptionsFor(
  family: string,
): readonly FontOption<FontWeight>[] {
  const choices = fontWeightChoices(family);
  return NUMERIC_FONT_WEIGHTS.filter((value) =>
    choices.includes(Number(value)),
  ).map(weightOption);
}

function sharedFontWeightOptions(
  families: readonly string[],
): readonly FontOption<FontWeight>[] {
  const [first, ...others] = families.map(fontWeightOptionsFor);
  if (first === undefined) return NUMERIC_FONT_WEIGHTS.map(weightOption);
  return first.filter((option) =>
    others.every((options) =>
      options.some((candidate) => candidate.value === option.value),
    ),
  );
}

function unavailableWeightOption(value: FontWeight): FontOption<FontWeight> {
  const option = weightOption(value);
  return {
    ...option,
    id: `${option.id}-unavailable`,
    label: `${option.label} (unavailable)`,
  };
}

export function fontWeightSelect(
  families: readonly string[],
  weight: FontWeight | null,
): FontWeightSelect {
  const options = sharedFontWeightOptions(families);
  if (weight === null) {
    return { options, value: null, isDisabled: options.length === 0 };
  }
  const value = numericFontWeight(weight);
  const isAvailable = options.some((option) => option.value === value);
  return {
    options: isAvailable
      ? options
      : [...options, unavailableWeightOption(value)],
    value,
    isDisabled: options.length === 0 || (options.length === 1 && isAvailable),
  };
}

export function isCatalogFontFamily(family: string): boolean {
  return findFontEntry(family) !== null;
}

export function documentFontFace(
  family: string,
  weight: FontWeight,
): FontFaceRequest | null {
  const face = resolveFontFace(family, weight);
  return face.kind === "catalog"
    ? { family: face.family, weight: face.weight }
    : null;
}

export function previewFontFace(family: string): FontFaceRequest | null {
  return documentFontFace(family, PREVIEW_FONT_WEIGHT);
}
