import { withAuth } from "@/db/middleware/auth";
import { duplicateProject } from "@/db/projectCopy";
import { findMembership } from "@/db/organizationMembers";
import { Project } from "@/db/schemas/projects";
import { canManageProjects } from "@/utils/organizationPermissions";
import { sanitizeInput } from "@/utils/sanitize";
import { isValidObjectId, type Types } from "mongoose";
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
  if (!id || typeof id !== "string" || !isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  try {
    const project = await Project.findById(id)
      .select("organization")
      .lean<{ organization: Types.ObjectId } | null>();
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
