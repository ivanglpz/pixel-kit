import { changeMemberRole } from "@/db/memberRequests";
import { authedRoute } from "@/db/middleware/route";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<unknown, { error: string; reason?: string }>({
  method: "PUT",
  action: "updating member role",
  handle: async (req, res) => {
    const { organizationId, memberId, role } = sanitizeInput(req.body ?? {});
    if (typeof memberId !== "string") {
      return res.status(400).json({ error: "Invalid or missing memberId" });
    }
    const reply = await changeMemberRole(req.userId, {
      organizationId,
      memberId,
      role,
    });
    return res.status(reply.status).json(reply.body);
  },
});
