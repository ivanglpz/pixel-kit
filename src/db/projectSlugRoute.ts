import { sanitizeInput } from "@/utils/sanitize";
import { authedRoute } from "./middleware/route";
import { updateProjectSlug, type ProjectSlugBody } from "./projectSlugRequest";

export const projectSlugRoute = authedRoute<ProjectSlugBody>({
  method: "PUT",
  action: "updating project address",
  handle: async (req, res) => {
    const reply = await updateProjectSlug(req.userId, sanitizeInput(req.body));
    return res.status(reply.status).json(reply.body);
  },
});
