import type { PageState } from "./document";

export interface ImageUsage {
  readonly layerCount: number;
  readonly pageIds: readonly string[];
}

const DATA_URL_PREFIX = "data:";

function isAssetSource(src: string): boolean {
  return src.trim() !== "" && !src.startsWith(DATA_URL_PREFIX);
}

function addUsage(current: ImageUsage | undefined, pageId: string): ImageUsage {
  if (current === undefined) return { layerCount: 1, pageIds: [pageId] };
  return {
    layerCount: current.layerCount + 1,
    pageIds: current.pageIds.includes(pageId)
      ? current.pageIds
      : [...current.pageIds, pageId],
  };
}

export function findImageUsages(
  pages: readonly PageState[],
): ReadonlyMap<string, ImageUsage> {
  const sources = pages.flatMap((page) =>
    Object.values(page.nodes)
      .map((node) => node.props.image.src)
      .filter(isAssetSource)
      .map((src) => ({ src, pageId: page.id })),
  );
  const usages = sources.reduce<Readonly<Record<string, ImageUsage>>>(
    (record, { src, pageId }) => ({
      ...record,
      [src]: addUsage(record[src], pageId),
    }),
    {},
  );
  return new Map(Object.entries(usages));
}
