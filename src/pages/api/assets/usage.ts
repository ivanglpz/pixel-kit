import { findReadableAssetUsage } from "@/db/assetBulk";
import { assetRoute } from "@/db/middleware/assetRoute";
import { parseAssetIds, type AssetUsage } from "@/domain/assets";

export default assetRoute<{ usage: readonly AssetUsage[] }>({
  method: "GET",
  action: "reading asset usage",
  handle: async (req, res) => {
    const assetIds = parseAssetIds(req.query.ids);
    if (assetIds === null) {
      return res
        .status(400)
        .json({ error: "Invalid asset ids", reason: "invalid-ids" });
    }
    const usage = await findReadableAssetUsage(req.userId, assetIds);
    return res.status(200).json({ usage });
  },
});
