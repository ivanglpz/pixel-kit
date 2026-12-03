import { receiveAssetUpload } from "@/db/assetUploadRequest";
import { assetRoute } from "@/db/middleware/assetRoute";
import type { AssetSummary } from "@/domain/assets";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default assetRoute<{ asset: AssetSummary }>({
  method: "POST",
  action: "uploading an asset",
  serverMessage: "The image couldn't be uploaded",
  handle: async (req, res) => {
    const result = await receiveAssetUpload(req, req.userId);
    if (result.kind === "rejected") {
      return res
        .status(result.status)
        .json({ error: result.error, reason: result.reason });
    }
    return res.status(201).json({ asset: result.asset });
  },
});
