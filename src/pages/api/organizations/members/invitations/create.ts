import { createInvitation } from "@/db/invitations";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import type {
  InvitationConflictReason,
  InvitationInvalidReason,
  OrganizationInvitation,
} from "@/domain/invitations";
import { validateInvitation } from "@/domain/invitations";
import { canManageMembers } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: OrganizationInvitation }
  | {
      error: string;
      reason:
        | InvitationInvalidReason
        | InvitationConflictReason
        | "not-manager";
    }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { organizationId, email, role } = sanitizeInput(req.body ?? {});

  try {
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageMembers(membership.role)) {
      return res.status(403).json({
        error: "Not allowed to invite members",
        reason: "not-manager",
      });
    }

    const validation = validateInvitation({ email, role });
    if (validation.kind === "invalid") {
      return res
        .status(400)
        .json({ error: "Invalid invitation", reason: validation.reason });
    }

    const result = await createInvitation({
      membership,
      email: validation.email,
      role: validation.role,
      now: new Date(),
    });
    if (result.kind === "conflict") {
      return res
        .status(409)
        .json({ error: "Invitation not created", reason: result.reason });
    }
    return res.status(201).json({ data: result.invitation });
  } catch (error) {
    console.error("Error creating invitation:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
