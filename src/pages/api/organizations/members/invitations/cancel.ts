import {
  cancelInvitation,
  findInvitationOrganizationId,
} from "@/db/invitations";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { canManageMembers } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: { invitationId: string } }
  | { error: string; reason: "not-manager" | "invitation-invalid" }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { invitationId } = sanitizeInput(req.body ?? {});
  if (typeof invitationId !== "string") {
    return res.status(400).json({ error: "Invalid or missing invitationId" });
  }

  try {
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
  } catch (error) {
    console.error("Error cancelling invitation:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
