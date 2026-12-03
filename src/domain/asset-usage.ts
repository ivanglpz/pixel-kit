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

interface ImageLayerRow extends LayerRow {
  readonly src: string;
}

function isImageLayerRow(row: LayerRow): row is ImageLayerRow {
  return row.kind === IMAGE_LAYER_KIND && row.src !== null;
}

function countByProject(
  rows: readonly ImageLayerRow[],
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    Object.entries(Object.groupBy(rows, (row) => row.projectId)).map(
      ([projectId, projectRows = []]) => [projectId, projectRows.length],
    ),
  );
}

function countLayersBySrc(rows: readonly LayerRow[]): LayerCountsBySrc {
  return Object.fromEntries(
    Object.entries(
      Object.groupBy(rows.filter(isImageLayerRow), (row) => row.src),
    ).map(([src, srcRows = []]) => [src, countByProject(srcRows)]),
  );
}

export function countAssetReferences(
  assets: readonly UsageAsset[],
  rows: readonly LayerRow[],
): readonly AssetReferenceCount[] {
  const countsBySrc = countLayersBySrc(rows);
  return assets.flatMap((asset) => {
    const counts = Object.hasOwn(countsBySrc, asset.url)
      ? countsBySrc[asset.url]
      : undefined;
    if (counts === undefined) return [];
    return Object.entries(counts).map(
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
      .map((reference) => {
        const knownName = Object.hasOwn(projectNames, reference.projectId)
          ? projectNames[reference.projectId]
          : undefined;
        return {
          _id: reference.projectId,
          name: knownName === undefined ? reference.projectId : knownName,
          layerCount: reference.layerCount,
        };
      });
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
