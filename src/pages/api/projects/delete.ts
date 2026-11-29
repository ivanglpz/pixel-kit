import { withAuth } from "@/db/middleware/auth";
import type { IOrganizationMember } from "@/db/schemas/organizations";
import { Organization } from "@/db/schemas/organizations";
import { deleteProjectDocuments } from "@/db/projectDocument";
import { deleteProjectAssets } from "@/db/assets";
import { Project } from "@/db/schemas/projects";
import { sanitizeInput } from "@/utils/sanitize";
import mongoose from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";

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
    const project = await Project.findById(id);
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
        .json({ error: "Not authorized to delete this project" });
    }

    await deleteProjectAssets(id);

    const deletedProject = await mongoose.connection.transaction(
      async (session) => {
        await deleteProjectDocuments([project._id], session);
        return Project.findByIdAndDelete(id, { session });
      },
    );

    return res.status(200).json({
      message: "Project deleted successfully",
      data: deletedProject,
    });
  } catch (error) {
    console.error("Error while deleting project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
