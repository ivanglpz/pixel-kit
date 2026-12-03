import { deleteAssetsForUser } from "@/db/assetBulk";
import { assetRoute } from "@/db/middleware/assetRoute";
import { parseAssetIds, type AssetDeletionResult } from "@/domain/assets";

function readAssetIds(body: unknown): readonly string[] | null {
  if (typeof body !== "object" || body === null) return null;
  const record: Readonly<Record<string, unknown>> = { ...body };
  return Array.isArray(record.assetIds) ? parseAssetIds(record.assetIds) : null;
}

export default assetRoute<{ results: readonly AssetDeletionResult[] }>({
  method: "POST",
  action: "deleting assets",
  handle: async (req, res) => {
    const assetIds = readAssetIds(req.body);
    if (assetIds === null) {
      return res
        .status(400)
        .json({ error: "Invalid request body", reason: "invalid-body" });
    }
    const results = await deleteAssetsForUser(req.userId, assetIds);
    return res.status(200).json({ results });
  },
});
