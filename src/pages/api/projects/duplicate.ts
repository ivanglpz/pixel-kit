import { withAuth } from "@/db/middleware/auth";
import { duplicateProject } from "@/db/projectCopy";
import { findMembership } from "@/db/organizationMembers";
import { findProjectOrganizationId } from "@/db/projectAccess";
import { canManageProjects } from "@/domain/organization-permissions";
import { isEntityId } from "@/domain/ids";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: Record<string, unknown> }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = sanitizeInput(req.body ?? {});
  if (!isEntityId(id)) {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  try {
    const organizationId = await findProjectOrganizationId(id);
    if (organizationId === null) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageProjects(membership.role)) {
      return res
        .status(403)
        .json({ error: "Not authorized to duplicate this project" });
    }

    const result = await duplicateProject(id, req.userId);
    if (result.kind === "not-found") {
      return res.status(404).json({ error: "Project not found" });
    }

    return res.status(201).json({
      message: "Project duplicated successfully",
      data: result.project,
    });
  } catch (error) {
    console.error("Error while duplicating project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
