import { findAssetAccessByOrganization } from "@/db/assetAccess";
import { deleteAssets, findAssetOwners } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import {
  decideAssetDeletion,
  parseAssetIds,
  type AssetDeletionResult,
} from "@/domain/assets";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason = "method-not-allowed" | "invalid-body" | "server-error";

type ResponseData =
  | { results: readonly AssetDeletionResult[] }
  | { error: string; reason: ErrorReason };

function readAssetIds(body: unknown): readonly string[] | null {
  if (typeof body !== "object" || body === null) return null;
  const record: Readonly<Record<string, unknown>> = { ...body };
  return Array.isArray(record.assetIds) ? parseAssetIds(record.assetIds) : null;
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  const assetIds = readAssetIds(req.body);
  if (assetIds === null) {
    return res
      .status(400)
      .json({ error: "Invalid request body", reason: "invalid-body" });
  }

  try {
    const owners = await findAssetOwners(assetIds);
    const accessByOrganization = await findAssetAccessByOrganization(
      req.userId,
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

    const results = decisions.map((entry): AssetDeletionResult => {
      if (entry.decision === "forbidden") {
        return { assetId: entry.assetId, kind: "forbidden" };
      }
      return deletedIds.includes(entry.assetId)
        ? { assetId: entry.assetId, kind: "deleted" }
        : { assetId: entry.assetId, kind: "not-found" };
    });
    return res.status(200).json({ results });
  } catch (error) {
    console.error("Asset delete error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
