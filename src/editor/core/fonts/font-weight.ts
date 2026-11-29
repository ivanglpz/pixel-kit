import type { FontWeight } from "../types";
import { findFontEntry } from "./font-entry";

export const FONT_WEIGHT_VALUES = [
  100, 200, 300, 400, 500, 600, 700, 800, 900,
] as const;

export const FONT_WEIGHT_LABELS: Readonly<Record<number, string>> = {
  100: "Thin",
  200: "Extra Light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semi Bold",
  700: "Bold",
  800: "Extra Bold",
  900: "Black",
};

export const NUMERIC_FONT_WEIGHTS = [
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
] as const satisfies readonly FontWeight[];

const KEYWORD_WEIGHTS: Readonly<Record<string, number>> = {
  normal: 400,
  bold: 700,
  lighter: 100,
  bolder: 700,
};

const NORMAL_WEIGHT = 400;
const MEDIUM_WEIGHT = 500;

export function canonicalFontWeight(weight: FontWeight): number {
  const keyword = KEYWORD_WEIGHTS[weight];
  if (keyword !== undefined) return keyword;
  const numeric = Number(weight);
  return Number.isFinite(numeric) ? numeric : NORMAL_WEIGHT;
}

function ascending(weights: readonly number[]): readonly number[] {
  return weights.toSorted((a, b) => a - b);
}

function descending(weights: readonly number[]): readonly number[] {
  return weights.toSorted((a, b) => b - a);
}

function candidateOrder(
  available: readonly number[],
  desired: number,
): readonly number[] {
  const below = descending(available.filter((weight) => weight < desired));
  const above = ascending(available.filter((weight) => weight > desired));
  if (desired >= NORMAL_WEIGHT && desired <= MEDIUM_WEIGHT) {
    const upToMedium = above.filter((weight) => weight <= MEDIUM_WEIGHT);
    const pastMedium = above.filter((weight) => weight > MEDIUM_WEIGHT);
    return [...upToMedium, ...below, ...pastMedium];
  }
  if (desired < NORMAL_WEIGHT) return [...below, ...above];
  return [...above, ...below];
}

export function resolveFontWeight(
  available: readonly number[],
  desired: number,
): number {
  if (available.includes(desired)) return desired;
  return candidateOrder(available, desired)[0] ?? desired;
}

export function fontWeightChoices(family: string): readonly number[] {
  return findFontEntry(family)?.weights ?? FONT_WEIGHT_VALUES;
}

export function toFontWeight(weight: number): FontWeight | null {
  return (
    NUMERIC_FONT_WEIGHTS.find((candidate) => Number(candidate) === weight) ??
    null
  );
}

export function weightForFamily(
  family: string,
  weight: FontWeight,
): FontWeight {
  const desired = canonicalFontWeight(weight);
  const resolved = resolveFontWeight(fontWeightChoices(family), desired);
  return resolved === desired ? weight : (toFontWeight(resolved) ?? weight);
}

export interface WeightedNode {
  readonly id: string;
  readonly fontWeight: FontWeight;
}

export interface FontFamilyPatch {
  readonly nodeIds: readonly string[];
  readonly fontWeight: FontWeight;
}

export function fontFamilyPatches(
  family: string,
  nodes: readonly WeightedNode[],
): readonly FontFamilyPatch[] {
  const weights = nodes.map((node) => weightForFamily(family, node.fontWeight));
  return [...new Set(weights)].map((fontWeight) => ({
    fontWeight,
    nodeIds: nodes
      .filter((_, index) => weights[index] === fontWeight)
      .map((node) => node.id),
  }));
}
