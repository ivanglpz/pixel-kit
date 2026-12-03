import {
  decideAssetDeletion,
  type AssetDeletionResult,
  type AssetUsage,
} from "@/domain/assets";
import { findAssetAccessByOrganization } from "./assetAccess";
import { deleteAssets, findAssetOwners, findAssetUsage } from "./assets";

export async function findReadableAssetUsage(
  userId: string,
  assetIds: readonly string[],
): Promise<readonly AssetUsage[]> {
  const owners = await findAssetOwners(assetIds);
  const accessByOrganization = await findAssetAccessByOrganization(
    userId,
    owners.map((owner) => owner.organizationId),
  );
  const readableIds = owners
    .filter(
      (owner) => accessByOrganization[owner.organizationId]?.kind === "member",
    )
    .map((owner) => owner.assetId);
  return findAssetUsage(readableIds);
}

export async function deleteAssetsForUser(
  userId: string,
  assetIds: readonly string[],
): Promise<readonly AssetDeletionResult[]> {
  const owners = await findAssetOwners(assetIds);
  const accessByOrganization = await findAssetAccessByOrganization(
    userId,
    owners.map((owner) => owner.organizationId),
  );
  const decisions = assetIds.map((assetId) => {
    const owner = owners.find((candidate) => candidate.assetId === assetId);
    const access =
      owner === undefined
        ? undefined
        : accessByOrganization[owner.organizationId];
    return {
      assetId,
      decision:
        access === undefined ? "not-found" : decideAssetDeletion(access),
    };
  });

  const deletedIds = await deleteAssets(
    decisions
      .filter((entry) => entry.decision === "delete")
      .map((entry) => entry.assetId),
  );

  return decisions.map((entry): AssetDeletionResult => {
    if (entry.decision === "forbidden") {
      return { assetId: entry.assetId, kind: "forbidden" };
    }
    return deletedIds.includes(entry.assetId)
      ? { assetId: entry.assetId, kind: "deleted" }
      : { assetId: entry.assetId, kind: "not-found" };
  });
}
