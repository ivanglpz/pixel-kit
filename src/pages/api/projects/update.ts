import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { Project } from "@/db/schemas/projects";
import type { IProjectSaved } from "@/db/schemas/types";
import { canManageProjects } from "@/utils/organizationPermissions";
import { sanitizeInput } from "@/utils/sanitize";
import { isValidObjectId, type Types } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: IProjectSaved }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { _id, name, previewUrl, isPublic } = sanitizeInput(req.body);

  if (!_id || typeof _id !== "string" || !isValidObjectId(_id)) {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  try {
    const project = await Project.findById(_id)
      .select("organization")
      .lean<{ organization: Types.ObjectId }>();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await findMembership(
      req.userId,
      project.organization.toString(),
    );
    if (membership === null || !canManageProjects(membership.role)) {
      return res.status(403).json({
        error: "Not authorized to update projects in this organization",
      });
    }

    const updatedProject = await Project.findOneAndUpdate(
      { _id },
      {
        ...(name && { name }),
        ...(previewUrl && { previewUrl }),
        ...(typeof isPublic === "boolean" && { isPublic }),
      },
      {
        new: true,
        projection: { updatedAt: 1, rev: 1 },
        timestamps: Boolean(name) || typeof isPublic === "boolean",
      },
    ).lean<IProjectSaved>();

    if (!updatedProject) {
      return res.status(404).json({ error: "Project not found" });
    }

    return res.status(200).json({
      message: "Project updated successfully",
      data: updatedProject,
    });
  } catch (error) {
    console.error("Error while updating project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
