import { findAssetAccess } from "@/db/assetAccess";
import { findAssetById } from "@/db/assets";
import { assetRoute } from "@/db/middleware/assetRoute";
import { isObjectIdString, type AssetSummary } from "@/domain/assets";

export default assetRoute<{ asset: AssetSummary }>({
  method: "GET",
  action: "looking up an asset",
  handle: async (req, res) => {
    const { id } = req.query;
    if (!isObjectIdString(id)) {
      return res
        .status(400)
        .json({ error: "Invalid asset id", reason: "invalid-id" });
    }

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
  },
});
