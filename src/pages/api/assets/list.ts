import { findScopeAssetAccess } from "@/db/assetAccess";
import { listAssets } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import { parseAssetListQuery, type AssetListPage } from "@/utils/assets";
import type { NextApiRequest, NextApiResponse } from "next";

type ErrorReason =
  | "method-not-allowed"
  | "invalid-query"
  | "forbidden"
  | "not-found"
  | "server-error";

type ResponseData = AssetListPage | { error: string; reason: ErrorReason };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  const parsed = parseAssetListQuery(req.query);
  if (parsed.kind === "invalid") {
    return res
      .status(400)
      .json({
        error: `Invalid query (${parsed.problem})`,
        reason: "invalid-query",
      });
  }

  try {
    const access = await findScopeAssetAccess(req.userId, parsed.value.scope);
    if (access.kind === "not-found") {
      return res.status(404).json({ error: "Not found", reason: "not-found" });
    }
    if (access.kind === "not-member") {
      return res
        .status(403)
        .json({ error: "Not authorized", reason: "forbidden" });
    }

    const page = await listAssets({
      organizationId: access.scope.organizationId,
      projectId: access.scope.projectId,
      types: parsed.value.types,
      uploadedBy: parsed.value.uploadedBy,
      usage: parsed.value.usage,
      sort: parsed.value.sort,
      offset: parsed.value.offset,
      limit: parsed.value.limit,
    });
    return res.status(200).json(page);
  } catch (error) {
    console.error("Asset list error:", error);
    return res
      .status(500)
      .json({ error: "Internal Server Error", reason: "server-error" });
  }
}

export default withAuth(handler);
