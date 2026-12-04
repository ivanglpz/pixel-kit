import { parseColor, toHex } from "./color-model";
import type { PageState } from "../core/document";

function visibleHex(color: string): string | null {
  const parsed = parseColor(color);
  return parsed === null || parsed.a === 0 ? null : toHex(parsed);
}

function pageColors(page: PageState): readonly string[] {
  const nodeColors = Object.values(page.nodes).flatMap((node) => [
    node.props.fillColor,
    ...(node.props.strokeWidth > 0 ? [node.props.strokeColor] : []),
  ]);
  return [page.color, ...nodeColors];
}

interface ColorCount {
  readonly hex: string;
  readonly count: number;
}

export function collectDocumentColors(
  pages: readonly PageState[],
  limit: number,
): readonly string[] {
  const hexes = pages
    .flatMap(pageColors)
    .map(visibleHex)
    .filter((hex) => hex !== null);
  const counts = Object.entries(Object.groupBy(hexes, (hex) => hex)).flatMap(
    ([hex, list]): readonly ColorCount[] =>
      list === undefined ? [] : [{ hex, count: list.length }],
  );
  return counts
    .toSorted((left, right) => right.count - left.count)
    .slice(0, limit)
    .map((entry) => entry.hex);
}
