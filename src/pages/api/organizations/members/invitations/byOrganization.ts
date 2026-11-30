import { listOrganizationInvitations } from "@/db/invitations";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import type { OrganizationInvitation } from "@/domain/invitations";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: readonly OrganizationInvitation[] }
  | { error: string; reason: "not-member" }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { organizationId } = sanitizeInput(req.query);

  try {
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null) {
      return res.status(403).json({
        error: "Not a member of this organization",
        reason: "not-member",
      });
    }
    const invitations = await listOrganizationInvitations(
      membership.organizationId,
    );
    return res.status(200).json({ data: invitations });
  } catch (error) {
    console.error("Error listing organization invitations:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
