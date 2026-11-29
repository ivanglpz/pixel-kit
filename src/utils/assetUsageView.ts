import type { AssetProjectUsage, AssetUsage } from "./assets";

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
