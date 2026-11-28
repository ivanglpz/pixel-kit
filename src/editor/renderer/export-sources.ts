import type { RenderNode } from "../core/scene";

export interface ExportSources {
  readonly images: readonly string[];
  readonly icons: readonly string[];
  readonly hasText: boolean;
}

function collectSubtree(
  nodes: Readonly<Record<string, RenderNode>>,
  ids: readonly string[],
): readonly RenderNode[] {
  return ids.flatMap((id) => {
    if (!Object.hasOwn(nodes, id)) return [];
    const node = nodes[id];
    return [node, ...collectSubtree(nodes, node.children)];
  });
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
    hasText: subtree.some((node) => node.kind === "TEXT"),
  };
}
