import type { Declaration } from "./types";

export function declarationsToCss(
  declarations: readonly Declaration[],
): string {
  return declarations
    .map(([property, value]) => `${property}:${value}`)
    .join(";");
}
