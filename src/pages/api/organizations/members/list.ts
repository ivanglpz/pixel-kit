import { withAuth } from "@/db/middleware/auth";
import { findMembership, listMembers } from "@/db/organizationMembers";
import type { OrganizationMember } from "@/domain/members";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: readonly OrganizationMember[] }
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
    const members = await listMembers(membership.organizationId);
    return res.status(200).json({ data: members });
  } catch (error) {
    console.error("Error while listing members:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
