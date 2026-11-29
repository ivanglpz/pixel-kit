import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { withResolvedData } from "@/db/projectDocument";
import { Project } from "@/db/schemas/projects";
import type { IProject, IProjectWithData } from "@/db/schemas/types";
import { sanitizeInput } from "@/utils/sanitize";
import { createServerTiming } from "@/utils/server-timing";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: IProjectWithData | null }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = sanitizeInput(req.query);

  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Missing or invalid project id" });
  }

  const timing = createServerTiming(res);
  try {
    const project = await timing.measure("project", () =>
      Project.findById(id).select("-data").lean<IProject>(),
    );

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await timing.measure("membership", () =>
      findMembership(req.userId, String(project.organization)),
    );
    if (membership === null) {
      return res.status(403).json({
        error: "Not authorized to view this project",
      });
    }

    const resolved = await withResolvedData(project, timing);
    if (resolved.kind === "unreadable") {
      console.error(`The project data couldn't be read (${resolved.reason})`);
      return res.status(500).json({ error: "Internal Server Error" });
    }
    return res.status(200).json({
      message: "Project retrieved successfully",
      data: resolved.project,
    });
  } catch (error) {
    console.error("Error while fetching project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
