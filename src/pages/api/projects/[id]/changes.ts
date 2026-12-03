import { authedRoute } from "@/db/middleware/route";
import {
  saveProjectChanges,
  type ProjectChangesBody,
} from "@/db/projectChangesRequest";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

export default authedRoute<ProjectChangesBody>({
  method: "PATCH",
  action: "saving project changes",
  handle: async (req, res) => {
    const reply = await saveProjectChanges(req.userId, req.query.id, req.body);
    return res.status(reply.status).json(reply.body);
  },
});
