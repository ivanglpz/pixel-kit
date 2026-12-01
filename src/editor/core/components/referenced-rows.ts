import type { ProjectRows } from "../records";

export function missingComponentIds(rows: ProjectRows): readonly string[] {
  const presentIds = new Set(rows.nodes.map((node) => node.nodeId));
  const referenced = rows.nodes.flatMap((node) =>
    node.props.instance === null ? [] : [node.props.instance.componentId],
  );
  return [...new Set(referenced)].filter((id) => !presentIds.has(id));
}

export function mergeRows(
  base: ProjectRows,
  extra: readonly ProjectRows[],
): ProjectRows {
  const loadedPageIds = new Set(base.pages.map((page) => page.pageId));
  const added = extra.filter((rows) =>
    rows.pages.every((page) => !loadedPageIds.has(page.pageId)),
  );
  return {
    pages: [...base.pages, ...added.flatMap((rows) => rows.pages)],
    nodes: [...base.nodes, ...added.flatMap((rows) => rows.nodes)],
  };
}
