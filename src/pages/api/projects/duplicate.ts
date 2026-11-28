import { withAuth } from "@/db/middleware/auth";
import { duplicateProject } from "@/db/projectCopy";
import type { IOrganizationMember } from "@/db/schemas/organizations";
import { Organization } from "@/db/schemas/organizations";
import { Project } from "@/db/schemas/projects";
import { sanitizeInput } from "@/utils/sanitize";
import { isValidObjectId } from "mongoose";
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
      .lean<{ organization: unknown } | null>();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const org = await Organization.findById(project.organization);
    if (!org) {
      return res.status(404).json({ error: "Organization not found" });
    }

    const actingMember = org.members.find(
      (m: IOrganizationMember) =>
        m.user.toString() === req.userId && ["owner", "admin"].includes(m.role),
    );
    if (!actingMember) {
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
