const PRECISION = 100;
const COLOR_PATTERN =
  /^(#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color)a?\([0-9a-z.,%\s/-]+\))$/i;
const FAMILY_FORBIDDEN = /[^\p{L}\p{N} _.&-]/gu;
const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*$/;

export const DEFAULT_COMPONENT_NAME = "Design";

export function round(value: number): number {
  const rounded = Math.round(value * PRECISION) / PRECISION;
  return rounded === 0 ? 0 : rounded;
}

export function num(value: number): string {
  return String(round(value));
}

export function px(value: number): string {
  return round(value) === 0 ? "0" : `${num(value)}px`;
}

export function safeColor(value: string | null): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.toLowerCase() === "transparent") return null;
  return COLOR_PATTERN.test(trimmed) ? trimmed : null;
}

export function cssFamily(family: string): string {
  const clean = family.replace(FAMILY_FORBIDDEN, "").trim();
  return `'${clean}', sans-serif`;
}

export function safeComponentName(name: string): string {
  return COMPONENT_NAME.test(name) ? name : DEFAULT_COMPONENT_NAME;
}
