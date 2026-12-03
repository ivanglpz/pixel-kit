import { authedRoute } from "@/db/middleware/route";
import { receiveThumbnailUpload } from "@/db/thumbnailUploadRequest";
import type { ProjectThumbnail } from "@/domain/assets";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default authedRoute<{ message: string; data: ProjectThumbnail }>({
  method: "POST",
  action: "uploading preview",
  failures: {
    methodNotAllowed: { error: "Method not allowed" },
    serverError: { error: "Error uploading preview image" },
  },
  handle: async (req, res) => {
    const result = await receiveThumbnailUpload(req, req.userId);
    if (result.kind === "rejected") {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(200).json({
      message: "Preview image uploaded successfully",
      data: result.thumbnail,
    });
  },
});
