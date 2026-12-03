import { resolveFontFace } from "../core/fonts/resolve-font";
import type { FontFaceRequest } from "../core/fonts/types";
import type { FontWeight } from "../core/types";
import type { RenderNode } from "../core/scene";
import { fontFaceKey } from "./fonts";

export interface FontSources {
  readonly fontFaces: readonly FontFaceRequest[];
  readonly unknownFamilies: readonly string[];
}

export interface ExportSources extends FontSources {
  readonly images: readonly string[];
  readonly icons: readonly string[];
}

function collectSubtree(
  nodes: Readonly<Record<string, RenderNode>>,
  ids: readonly string[],
): readonly RenderNode[] {
  return ids.flatMap((id) => {
    const node = Object.hasOwn(nodes, id) ? nodes[id] : undefined;
    if (node === undefined) return [];
    return [node, ...collectSubtree(nodes, node.children)];
  });
}

interface TextFont {
  readonly family: string;
  readonly weight: FontWeight;
}

function uniqueBy<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
): readonly Item[] {
  return [...new Map(items.map((item) => [keyOf(item), item])).values()];
}

function textFontKey(font: TextFont): string {
  return `${font.family}:${font.weight}`;
}

function textFontsOf(nodes: readonly RenderNode[]): readonly TextFont[] {
  return uniqueBy(
    nodes.flatMap((node) =>
      node.kind === "TEXT"
        ? [{ family: node.fontFamily, weight: node.fontWeight }]
        : [],
    ),
    textFontKey,
  );
}

export function fontSourcesOf(nodes: readonly RenderNode[]): FontSources {
  const resolved = textFontsOf(nodes).map((font) =>
    resolveFontFace(font.family, font.weight),
  );
  return {
    fontFaces: uniqueBy(
      resolved.flatMap((face) =>
        face.kind === "catalog"
          ? [{ family: face.family, weight: face.weight }]
          : [],
      ),
      fontFaceKey,
    ),
    unknownFamilies: [
      ...new Set(
        resolved.flatMap((face) =>
          face.kind === "unknown" ? [face.family] : [],
        ),
      ),
    ],
  };
}

export function exportSourcesOf(
  nodes: Readonly<Record<string, RenderNode>>,
  rootIds: readonly string[],
): ExportSources {
  const subtree = collectSubtree(nodes, rootIds);
  return {
    images: subtree.flatMap((node) =>
      node.kind === "IMAGE" ? [node.src] : [],
    ),
    icons: subtree.flatMap((node) =>
      node.kind === "ICON" ? [node.source] : [],
    ),
    ...fontSourcesOf(subtree),
  };
}
