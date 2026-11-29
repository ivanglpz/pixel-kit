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

function countLayersBySrc(
  rows: readonly LayerRow[],
): ReadonlyMap<string, ReadonlyMap<string, number>> {
  const counts = new Map<string, Map<string, number>>();
  rows.forEach((row) => {
    if (row.kind !== IMAGE_LAYER_KIND || row.src === null) return;
    const perProject = counts.get(row.src);
    if (perProject === undefined) {
      counts.set(row.src, new Map([[row.projectId, 1]]));
      return;
    }
    const current = perProject.get(row.projectId);
    perProject.set(row.projectId, current === undefined ? 1 : current + 1);
  });
  return counts;
}

export function countAssetReferences(
  assets: readonly UsageAsset[],
  rows: readonly LayerRow[],
): readonly AssetReferenceCount[] {
  const countsBySrc = countLayersBySrc(rows);
  return assets.flatMap((asset) => {
    const perProject = countsBySrc.get(asset.url);
    if (perProject === undefined) return [];
    return [...perProject].map(([projectId, layerCount]) => ({
      assetId: asset.assetId,
      projectId,
      layerCount,
    }));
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
