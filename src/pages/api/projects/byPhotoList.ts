import { withAuth } from "@/db/middleware/auth";
import { Organization } from "@/db/schemas/organizations";
import { PhotoSchema } from "@/db/schemas/photos";
import { Project } from "@/db/schemas/projects";
import type { IPhoto } from "@/db/schemas/types";
import { sanitizeInput } from "@/utils/sanitize";
import { isValidObjectId, Types } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { message: string; data: IPhoto[] } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { projectId } = sanitizeInput(req.query);
  if (
    !projectId ||
    typeof projectId !== "string" ||
    !isValidObjectId(projectId)
  ) {
    return res.status(400).json({ error: "Invalid or missing projectId" });
  }

  try {
    const project = await Project.findById(projectId)
      .select("organization")
      .lean<{ organization: Types.ObjectId }>();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const isMember = await Organization.exists({
      _id: project.organization,
      "members.user": req.userId,
    });
    if (!isMember) {
      return res.status(403).json({
        error: "Not authorized to view photos from this project",
      });
    }

    const photos = await PhotoSchema.find(
      {
        projectId: new Types.ObjectId(projectId),
        type: { $ne: "PREVIEW" },
      },
      { createdBy: 0, folder: 0, projectId: 0 },
    ).lean<IPhoto[]>();

    return res.status(200).json({
      message: "Photos retrieved successfully",
      data: photos,
    });
  } catch (error) {
    console.error("Error while fetching photos:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
