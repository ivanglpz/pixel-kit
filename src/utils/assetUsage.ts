import type { AssetUsage } from "./assets";

export interface UsageAsset {
  readonly assetId: string;
  readonly url: string;
}

export interface LayerRow {
  readonly projectId: string;
  readonly kind: string;
  readonly src: string | null;
}

export interface AssetReferenceCount {
  readonly assetId: string;
  readonly projectId: string;
  readonly layerCount: number;
}

const IMAGE_LAYER_KIND = "IMAGE";

type LayerCountsBySrc = Readonly<
  Record<string, Readonly<Record<string, number>>>
>;

function countLayersBySrc(rows: readonly LayerRow[]): LayerCountsBySrc {
  return rows.reduce<LayerCountsBySrc>((counts, row) => {
    if (row.kind !== IMAGE_LAYER_KIND || row.src === null) return counts;
    const perProject = Object.hasOwn(counts, row.src) ? counts[row.src] : {};
    const current = Object.hasOwn(perProject, row.projectId)
      ? perProject[row.projectId]
      : 0;
    return {
      ...counts,
      [row.src]: { ...perProject, [row.projectId]: current + 1 },
    };
  }, {});
}

export function countAssetReferences(
  assets: readonly UsageAsset[],
  rows: readonly LayerRow[],
): readonly AssetReferenceCount[] {
  const countsBySrc = countLayersBySrc(rows);
  return assets.flatMap((asset) => {
    if (!Object.hasOwn(countsBySrc, asset.url)) return [];
    return Object.entries(countsBySrc[asset.url]).map(
      ([projectId, layerCount]) => ({
        assetId: asset.assetId,
        projectId,
        layerCount,
      }),
    );
  });
}

export function summarizeAssetUsage(
  assetIds: readonly string[],
  references: readonly AssetReferenceCount[],
  projectNames: Readonly<Record<string, string>>,
): readonly AssetUsage[] {
  return assetIds.map((assetId) => {
    const projects = references
      .filter((reference) => reference.assetId === assetId)
      .map((reference) => ({
        _id: reference.projectId,
        name: Object.hasOwn(projectNames, reference.projectId)
          ? projectNames[reference.projectId]
          : reference.projectId,
        layerCount: reference.layerCount,
      }));
    return {
      assetId,
      layerCount: projects.reduce(
        (total, project) => total + project.layerCount,
        0,
      ),
      projects,
    };
  });
}

export function selectUsedAssetIds(
  references: readonly AssetReferenceCount[],
): ReadonlySet<string> {
  return new Set(references.map((reference) => reference.assetId));
}
