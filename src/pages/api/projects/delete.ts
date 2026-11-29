import type { Types } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { deleteProjectWithDocuments } from "@/db/projectDeletion";
import { Project } from "@/db/schemas/projects";
import { canManageProjects } from "@/utils/organizationPermissions";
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
  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  try {
    const project = await Project.findById(id)
      .select("organization")
      .lean<{ _id: Types.ObjectId; organization: Types.ObjectId }>();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await findMembership(
      req.userId,
      project.organization.toString(),
    );
    if (membership === null || !canManageProjects(membership.role)) {
      return res
        .status(403)
        .json({ error: "Not authorized to delete this project" });
    }

    await deleteProjectWithDocuments(project._id.toString());

    return res.status(200).json({
      message: "Project deleted successfully",
      data: { id: project._id.toString() },
    });
  } catch (error) {
    console.error("Error while deleting project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
