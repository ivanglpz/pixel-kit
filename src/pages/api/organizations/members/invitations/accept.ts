import { acceptInvitation } from "@/db/invitations";
import { authedRoute } from "@/db/middleware/route";
import type { OrganizationSummary } from "@/domain/organizations";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<
  { data: OrganizationSummary },
  { error: string; reason?: "invitation-invalid" }
>({
  method: "POST",
  action: "accepting invitation",
  handle: async (req, res) => {
    const { invitationId } = sanitizeInput(req.body ?? {});
    if (typeof invitationId !== "string") {
      return res.status(400).json({ error: "Invalid or missing invitationId" });
    }

    const result = await acceptInvitation(req.userId, invitationId, new Date());
    switch (result.kind) {
      case "accepted":
        return res.status(200).json({ data: result.organization });
      case "not-found":
        return res.status(404).json({ error: "Invitation not found" });
      case "forbidden":
        return res.status(403).json({ error: "Not authorized" });
      case "invalid":
        return res.status(410).json({
          error: "The invitation is no longer pending",
          reason: "invitation-invalid",
        });
    }
  },
});
