import { authedRoute } from "@/db/middleware/route";
import { findMembership, removeMember } from "@/db/organizationMembers";
import { decideMemberRemoval } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<
  { data: { memberId: string } },
  { error: string; reason?: string }
>({
  method: "POST",
  action: "removing member",
  handle: async (req, res) => {
    const { organizationId, memberId } = sanitizeInput(req.body ?? {});
    if (typeof memberId !== "string") {
      return res.status(400).json({ error: "Invalid or missing memberId" });
    }

    const actor = await findMembership(req.userId, organizationId);
    if (actor === null) {
      return res.status(403).json({
        error: "Not allowed to manage members",
        reason: "not-manager",
      });
    }
    const target = await findMembership(memberId, actor.organizationId);
    if (target === null) {
      return res.status(404).json({ error: "Member not found" });
    }

    const decision = decideMemberRemoval(actor, target);
    if (decision.kind === "denied") {
      return res
        .status(403)
        .json({ error: "Removal not allowed", reason: decision.reason });
    }

    if (!(await removeMember(actor, target.userId))) {
      return res.status(404).json({ error: "Member not found" });
    }
    return res.status(200).json({ data: { memberId: target.userId } });
  },
});
