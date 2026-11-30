import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { findProjectOrganizationId } from "@/db/projectAccess";
import { deleteProjectWithDocuments } from "@/db/projectDeletion";
import { canManageProjects } from "@/domain/organization-permissions";
import { isEntityId } from "@/domain/ids";
import { sanitizeInput } from "@/utils/sanitize";

type ResponseData =
  | { message: string; data: unknown | null }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = sanitizeInput(req.query);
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
        .json({ error: "Not authorized to delete this project" });
    }

    await deleteProjectWithDocuments(id);

    return res.status(200).json({
      message: "Project deleted successfully",
      data: { id },
    });
  } catch (error) {
    console.error("Error while deleting project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
