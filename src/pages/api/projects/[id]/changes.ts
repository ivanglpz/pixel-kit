import { withAuth } from "@/db/middleware/auth";
import { applyProjectChanges } from "@/db/projectDocument";
import { findMembership } from "@/db/organizationMembers";
import { Project } from "@/db/schemas/projects";
import type { IProjectSaved } from "@/db/schemas/types";
import { parseProjectChanges } from "@/editor/document";
import { canManageProjects } from "@/utils/organizationPermissions";
import { isValidObjectId, type Types } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: IProjectSaved }
  | { error: string; rev?: number };

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PATCH") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  if (typeof id !== "string" || !isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  const changes = parseProjectChanges(req.body);
  if (changes === null) {
    return res.status(400).json({ error: "Invalid changes" });
  }

  try {
    const project = await Project.findById(id)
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

    const result = await applyProjectChanges(id, changes);
    switch (result.kind) {
      case "applied":
        return res.status(200).json({
          message: "Project changes saved successfully",
          data: result.saved,
        });
      case "conflict":
        return res.status(409).json({
          error: "The project was changed somewhere else",
          rev: result.rev,
        });
      case "not-found":
        return res.status(404).json({ error: "Project not found" });
      case "unreadable":
        return res.status(422).json({
          error: `The project data couldn't be read (${result.reason})`,
        });
    }
  } catch (error) {
    console.error("Error while saving project changes:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
