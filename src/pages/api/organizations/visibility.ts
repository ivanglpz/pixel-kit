import { authedRoute } from "@/db/middleware/route";
import {
  readVisibility,
  writeVisibility,
  type VisibilityBody,
} from "@/db/organizationVisibilityRequest";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<VisibilityBody>({
  method: ["GET", "PUT"],
  action: "handling organization visibility",
  handle: async (req, res) => {
    const reply =
      req.method === "GET"
        ? await readVisibility(
            req.userId,
            sanitizeInput(req.query).organizationId,
          )
        : await writeVisibility(req.userId, sanitizeInput(req.body ?? {}));
    return res.status(reply.status).json(reply.body);
  },
});
