import { findScopeAssetAccess } from "@/db/assetAccess";
import { listAssets } from "@/db/assets";
import { assetRoute, rejectScopeAccess } from "@/db/middleware/assetRoute";
import { parseAssetListQuery, type AssetListPage } from "@/domain/assets";

export default assetRoute<AssetListPage>({
  method: "GET",
  action: "listing assets",
  handle: async (req, res) => {
    const parsed = parseAssetListQuery(req.query);
    if (parsed.kind === "invalid") {
      return res.status(400).json({
        error: `Invalid query (${parsed.problem})`,
        reason: "invalid-query",
      });
    }

    const access = await findScopeAssetAccess(req.userId, parsed.value.scope);
    if (rejectScopeAccess(res, access)) return;

    const { scope } = access;
    const page = await listAssets({
      organizationId: scope.organizationId,
      projectId: scope.projectId,
      types: parsed.value.types,
      uploadedBy: parsed.value.uploadedBy,
      usage: parsed.value.usage,
      sort: parsed.value.sort,
      offset: parsed.value.offset,
      limit: parsed.value.limit,
    });
    return res.status(200).json(page);
  },
});
