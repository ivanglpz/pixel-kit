import { authedRoute } from "@/db/middleware/route";
import {
  updateProjectDetails,
  type ProjectDetailsBody,
} from "@/db/projectDetailsRequest";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<ProjectDetailsBody>({
  method: "PUT",
  action: "updating project",
  handle: async (req, res) => {
    const reply = await updateProjectDetails(
      req.userId,
      sanitizeInput(req.body),
    );
    return res.status(reply.status).json(reply.body);
  },
});
