import type {
  AssetDeletionResult,
  AssetProjectUsage,
  AssetUsage,
} from "./assets";

export interface LiveAssetUsage {
  readonly projectId: string;
  readonly projectName: string;
  readonly layerCount: number;
}

export type AssetDeleteState =
  | { readonly kind: "denied"; readonly reason: "not-manager" }
  | { readonly kind: "checking-usage" }
  | {
      readonly kind: "allowed";
      readonly usedIds: readonly string[];
      readonly unusedIds: readonly string[];
    };

export interface AssetDeletionSummary {
  readonly deletedIds: readonly string[];
  readonly failedIds: readonly string[];
}

export const ASSET_USAGE_PROJECTS_SHOWN = 5;

export const NOT_USED_MESSAGE = "Not used in any project.";

export function formatLayerCount(layerCount: number): string {
  return `${layerCount} ${layerCount === 1 ? "layer" : "layers"}`;
}

export function mergeAssetUsage(
  server: AssetUsage,
  live: LiveAssetUsage,
): AssetUsage {
  const others = server.projects.filter(
    (project) => project._id !== live.projectId,
  );
  const current: readonly AssetProjectUsage[] =
    live.layerCount > 0
      ? [
          {
            _id: live.projectId,
            name: live.projectName,
            layerCount: live.layerCount,
          },
        ]
      : [];
  const projects = [...current, ...others];
  return {
    assetId: server.assetId,
    layerCount: projects.reduce((sum, project) => sum + project.layerCount, 0),
    projects,
  };
}

export function describeAssetUsage(
  usage: AssetUsage,
  currentProjectId: string | null,
): string {
  const [only, ...rest] = usage.projects;
  if (only === undefined || usage.layerCount === 0) return NOT_USED_MESSAGE;
  const layers = formatLayerCount(usage.layerCount);
  if (rest.length > 0) {
    return `Used in ${layers} across ${usage.projects.length} projects`;
  }
  const where = only._id === currentProjectId ? "this project" : only.name;
  return `Used in ${layers} in ${where}`;
}

export function resolveAssetDeleteState(input: {
  readonly canWrite: boolean;
  readonly usages: readonly AssetUsage[] | null;
}): AssetDeleteState {
  if (!input.canWrite) return { kind: "denied", reason: "not-manager" };
  if (input.usages === null) return { kind: "checking-usage" };
  return {
    kind: "allowed",
    usedIds: input.usages
      .filter((usage) => usage.layerCount > 0)
      .map((usage) => usage.assetId),
    unusedIds: input.usages
      .filter((usage) => usage.layerCount === 0)
      .map((usage) => usage.assetId),
  };
}

function addProjectUsage(
  totals: readonly AssetProjectUsage[],
  project: AssetProjectUsage,
): readonly AssetProjectUsage[] {
  const isListed = totals.some((total) => total._id === project._id);
  if (!isListed) return [...totals, project];
  return totals.map((total) =>
    total._id === project._id
      ? { ...total, layerCount: total.layerCount + project.layerCount }
      : total,
  );
}

export function sumProjectUsage(
  usages: readonly AssetUsage[],
): readonly AssetProjectUsage[] {
  return usages.flatMap((usage) => usage.projects).reduce(addProjectUsage, []);
}

export function describeSeveralAssetsUsage(
  usages: readonly AssetUsage[],
): string {
  const used = usages.filter((usage) => usage.layerCount > 0);
  const projects = sumProjectUsage(used);
  const [only] = projects;
  if (only === undefined) return NOT_USED_MESSAGE;
  const verb = used.length === 1 ? "is" : "are";
  const layers = formatLayerCount(
    used.reduce((sum, usage) => sum + usage.layerCount, 0),
  );
  const where =
    projects.length === 1
      ? `in ${only.name}`
      : `across ${projects.length} projects`;
  return `${used.length} of them ${verb} used in ${layers} ${where}.`;
}

export function summarizeAssetDeletion(
  results: readonly AssetDeletionResult[],
): AssetDeletionSummary {
  return {
    deletedIds: results
      .filter((result) => result.kind !== "forbidden")
      .map((result) => result.assetId),
    failedIds: results
      .filter((result) => result.kind === "forbidden")
      .map((result) => result.assetId),
  };
}

function formatImageCount(count: number): string {
  return `${count} ${count === 1 ? "image" : "images"}`;
}

export function describeAssetDeletion(summary: AssetDeletionSummary): string {
  const deleted = summary.deletedIds.length;
  const failed = summary.failedIds.length;
  if (failed > 0) {
    return `${formatImageCount(deleted)} deleted. ${failed} couldn't be deleted.`;
  }
  return deleted === 1
    ? "Image deleted"
    : `${formatImageCount(deleted)} deleted`;
}
