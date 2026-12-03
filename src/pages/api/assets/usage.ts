import { findAssetAccessByOrganization } from "@/db/assetAccess";
import { findAssetOwners, findAssetUsage } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import { parseAssetIds, type AssetUsage } from "@/domain/assets";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason = "method-not-allowed" | "invalid-ids" | "server-error";

type ResponseData =
  | { usage: readonly AssetUsage[] }
  | { error: string; reason: ErrorReason };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  const assetIds = parseAssetIds(req.query.ids);
  if (assetIds === null) {
    return res
      .status(400)
      .json({ error: "Invalid asset ids", reason: "invalid-ids" });
  }

  try {
    const owners = await findAssetOwners(assetIds);
    const accessByOrganization = await findAssetAccessByOrganization(
      req.userId,
      owners.map((owner) => owner.organizationId),
    );
    const readableIds = owners
      .filter(
        (owner) =>
          accessByOrganization[owner.organizationId]?.kind === "member",
      )
      .map((owner) => owner.assetId);

    return res.status(200).json({ usage: await findAssetUsage(readableIds) });
  } catch (error) {
    console.error("Asset usage error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
