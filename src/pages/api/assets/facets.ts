import { findScopeAssetAccess } from "@/db/assetAccess";
import { listAssetFacets } from "@/db/assets";
import { assetRoute, rejectScopeAccess } from "@/db/middleware/assetRoute";
import { parseAssetScopeQuery, type AssetFacets } from "@/domain/assets";

export default assetRoute<AssetFacets>({
  method: "GET",
  action: "listing asset facets",
  handle: async (req, res) => {
    const parsed = parseAssetScopeQuery(req.query);
    if (parsed.kind === "invalid") {
      return res.status(400).json({
        error: `Invalid query (${parsed.problem})`,
        reason: "invalid-query",
      });
    }

    const access = await findScopeAssetAccess(req.userId, parsed.value);
    if (rejectScopeAccess(res, access)) return;

    return res.status(200).json(await listAssetFacets(access.scope));
  },
});
