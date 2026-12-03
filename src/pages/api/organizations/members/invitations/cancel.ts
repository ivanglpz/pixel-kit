import {
  cancelInvitation,
  findInvitationOrganizationId,
} from "@/db/invitations";
import { authedRoute } from "@/db/middleware/route";
import { findMembership } from "@/db/organizationMembers";
import { canManageMembers } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<
  { data: { invitationId: string } },
  { error: string; reason?: "not-manager" | "invitation-invalid" }
>({
  method: "POST",
  action: "cancelling invitation",
  handle: async (req, res) => {
    const { invitationId } = sanitizeInput(req.body ?? {});
    if (typeof invitationId !== "string") {
      return res.status(400).json({ error: "Invalid or missing invitationId" });
    }

    const organizationId = await findInvitationOrganizationId(invitationId);
    if (organizationId === null) {
      return res.status(404).json({ error: "Invitation not found" });
    }
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageMembers(membership.role)) {
      return res.status(403).json({
        error: "Not allowed to cancel invitations",
        reason: "not-manager",
      });
    }

    const result = await cancelInvitation(invitationId);
    if (result.kind === "invalid") {
      return res.status(410).json({
        error: "The invitation is no longer pending",
        reason: "invitation-invalid",
      });
    }
    return res.status(200).json({ data: { invitationId } });
  },
});
