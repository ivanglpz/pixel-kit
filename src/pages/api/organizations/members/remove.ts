import { withAuth } from "@/db/middleware/auth";
import { findMembership, removeMember } from "@/db/organizationMembers";
import type { RoleDeniedReason } from "@/domain/organization-permissions";
import { decideMemberRemoval } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: { memberId: string } }
  | { error: string; reason: RoleDeniedReason }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { organizationId, memberId } = sanitizeInput(req.body ?? {});
  if (typeof memberId !== "string") {
    return res.status(400).json({ error: "Invalid or missing memberId" });
  }

  try {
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

    const isRemoved = await removeMember(actor, target.userId);
    if (!isRemoved) {
      return res.status(404).json({ error: "Member not found" });
    }
    return res.status(200).json({ data: { memberId: target.userId } });
  } catch (error) {
    console.error("Error while removing member:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
