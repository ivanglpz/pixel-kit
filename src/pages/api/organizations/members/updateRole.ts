import { withAuth } from "@/db/middleware/auth";
import { findMembership, updateMemberRole } from "@/db/organizationMembers";
import type {
  AssignableRole,
  RoleDeniedReason,
} from "@/domain/organization-permissions";
import { decideRoleChange } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { data: { memberId: string; role: AssignableRole } }
  | { error: string; reason: RoleDeniedReason }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { organizationId, memberId, role } = sanitizeInput(req.body ?? {});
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

    const decision = decideRoleChange(actor, target, role);
    if (decision.kind === "denied") {
      return res
        .status(decision.reason === "role-not-allowed" ? 400 : 403)
        .json({ error: "Role change not allowed", reason: decision.reason });
    }

    const isUpdated = await updateMemberRole(
      actor.organizationId,
      target.userId,
      decision.role,
    );
    if (!isUpdated) {
      return res.status(404).json({ error: "Member not found" });
    }
    return res
      .status(200)
      .json({ data: { memberId: target.userId, role: decision.role } });
  } catch (error) {
    console.error("Error while updating member role:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
