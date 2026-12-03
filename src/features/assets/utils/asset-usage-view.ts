import type {
  AssetDeletionResult,
  AssetProjectUsage,
  AssetUsage,
} from "@/domain/assets";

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

export type AssetDeletionBatch =
  | {
      readonly kind: "fulfilled";
      readonly results: readonly AssetDeletionResult[];
    }
  | { readonly kind: "rejected"; readonly assetIds: readonly string[] };

export interface AssetDeletionFailure {
  readonly assetId: string;
  readonly reason: "forbidden" | "server";
}

export interface AssetDeletionSummary {
  readonly deletedIds: readonly string[];
  readonly failures: readonly AssetDeletionFailure[];
}

export type AssetUsageSummary =
  | { readonly kind: "unused" }
  | {
      readonly kind: "one-project";
      readonly layerCount: number;
      readonly projectName: string | null;
    }
  | {
      readonly kind: "several-projects";
      readonly layerCount: number;
      readonly projectCount: number;
    };

export type SeveralAssetsUsageSummary =
  | { readonly kind: "unused" }
  | {
      readonly kind: "used";
      readonly usedCount: number;
      readonly layerCount: number;
      readonly projectCount: number;
      readonly projectName: string;
    };

export const ASSET_USAGE_PROJECTS_SHOWN = 5;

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

export function summarizeAssetUsage(
  usage: AssetUsage,
  currentProjectId: string | null,
): AssetUsageSummary {
  const [only, ...rest] = usage.projects;
  if (only === undefined || usage.layerCount === 0) return { kind: "unused" };
  if (rest.length > 0) {
    return {
      kind: "several-projects",
      layerCount: usage.layerCount,
      projectCount: usage.projects.length,
    };
  }
  return {
    kind: "one-project",
    layerCount: usage.layerCount,
    projectName: only._id === currentProjectId ? null : only.name,
  };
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

export function summarizeSeveralAssetsUsage(
  usages: readonly AssetUsage[],
): SeveralAssetsUsageSummary {
  const used = usages.filter((usage) => usage.layerCount > 0);
  const projects = sumProjectUsage(used);
  const [only] = projects;
  if (only === undefined) return { kind: "unused" };
  return {
    kind: "used",
    usedCount: used.length,
    layerCount: used.reduce((sum, usage) => sum + usage.layerCount, 0),
    projectCount: projects.length,
    projectName: only.name,
  };
}

type SettledDeletion =
  | {
      readonly status: "fulfilled";
      readonly value: readonly AssetDeletionResult[];
    }
  | { readonly status: "rejected"; readonly reason?: unknown };

export function toAssetDeletionBatches(
  idBatches: readonly (readonly string[])[],
  settled: readonly SettledDeletion[],
): readonly AssetDeletionBatch[] {
  return idBatches.map((assetIds, index): AssetDeletionBatch => {
    const outcome = settled[index];
    return outcome?.status === "fulfilled"
      ? { kind: "fulfilled", results: outcome.value }
      : { kind: "rejected", assetIds };
  });
}

function toBatchFailures(
  batch: AssetDeletionBatch,
): readonly AssetDeletionFailure[] {
  if (batch.kind === "rejected") {
    return batch.assetIds.map((assetId) => ({ assetId, reason: "server" }));
  }
  return batch.results
    .filter((result) => result.kind === "forbidden")
    .map((result) => ({ assetId: result.assetId, reason: "forbidden" }));
}

function toBatchDeletedIds(batch: AssetDeletionBatch): readonly string[] {
  if (batch.kind === "rejected") return [];
  return batch.results
    .filter((result) => result.kind !== "forbidden")
    .map((result) => result.assetId);
}

export function summarizeAssetDeletion(
  batches: readonly AssetDeletionBatch[],
): AssetDeletionSummary {
  return {
    deletedIds: batches.flatMap(toBatchDeletedIds),
    failures: batches.flatMap(toBatchFailures),
  };
}

export function hasDeletionFailure(
  summary: AssetDeletionSummary,
  reason: AssetDeletionFailure["reason"],
): boolean {
  return summary.failures.some((failure) => failure.reason === reason);
}
