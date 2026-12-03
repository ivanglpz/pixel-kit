import { inviteMember } from "@/db/memberRequests";
import { authedRoute } from "@/db/middleware/route";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<unknown, { error: string; reason?: string }>({
  method: "POST",
  action: "creating invitation",
  handle: async (req, res) => {
    const reply = await inviteMember(req.userId, sanitizeInput(req.body ?? {}));
    return res.status(reply.status).json(reply.body);
  },
});
