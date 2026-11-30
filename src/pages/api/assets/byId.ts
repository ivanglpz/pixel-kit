import { findAssetAccess } from "@/db/assetAccess";
import { findAssetById } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import { isObjectIdString, type AssetSummary } from "@/domain/assets";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason =
  | "method-not-allowed"
  | "invalid-id"
  | "not-found"
  | "server-error";

type ResponseData =
  | { asset: AssetSummary }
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

  const { id } = req.query;
  if (!isObjectIdString(id)) {
    return res
      .status(400)
      .json({ error: "Invalid asset id", reason: "invalid-id" });
  }

  try {
    const found = await findAssetById(id);
    const access =
      found === null
        ? null
        : await findAssetAccess(req.userId, found.organizationId);
    if (found === null || access === null || access.kind !== "member") {
      return res
        .status(404)
        .json({ error: "Asset not found", reason: "not-found" });
    }

    return res.status(200).json({ asset: found.asset });
  } catch (error) {
    console.error("Asset lookup error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
