export const FONT_FALLBACK_STACK = "sans-serif";

export function quoteFontFamily(family: string): string {
  return `"${family.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

export function fontFamilyStack(family: string): string {
  return `${quoteFontFamily(family)}, ${FONT_FALLBACK_STACK}`;
}
