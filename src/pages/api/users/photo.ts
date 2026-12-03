import {
  deleteAvatar,
  uploadAvatar,
  type AvatarBody,
} from "@/db/avatarRequest";
import { authedRoute } from "@/db/middleware/route";
import { reportError } from "@/utils/report-error";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default authedRoute<AvatarBody>({
  method: ["POST", "DELETE"],
  action: "updating the profile photo",
  handle: async (req, res) => {
    if (req.method === "DELETE") {
      const removed = await deleteAvatar(req.userId);
      return res.status(removed.status).json(removed.body);
    }
    try {
      const uploaded = await uploadAvatar(req, req.userId);
      return res.status(uploaded.status).json(uploaded.body);
    } catch (error) {
      reportError("Upload error:", error);
      return res.status(502).json({ error: "Error uploading profile image" });
    }
  },
});
