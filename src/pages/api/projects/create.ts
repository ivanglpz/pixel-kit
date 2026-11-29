import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { createProjectWithFirstPage } from "@/db/projectCreation";
import { emitPostHogLog } from "@/lib/posthog-logs";
import { canManageProjects } from "@/utils/organizationPermissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: Record<string, unknown> }
  | { error: string };

function withoutData(
  project: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(project).filter(([key]) => key !== "data"),
  );
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, organization } = sanitizeInput(req.body);

  if (!name || !organization) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const membership = await findMembership(req.userId, organization);
    if (membership === null || !canManageProjects(membership.role)) {
      return res.status(403).json({
        error: "Not authorized to create projects in this organization",
      });
    }

    const created = await createProjectWithFirstPage({
      name,
      organizationId: organization,
      userId: req.userId,
    });
    const newProject = withoutData(created.project);

    emitPostHogLog("info", "project creation completed", {
      endpoint: "/api/projects/create",
      outcome: "created",
    });

    return res.status(201).json({
      message: "Project created successfully",
      data: newProject,
    });
  } catch (error) {
    emitPostHogLog("error", "project creation completed", {
      endpoint: "/api/projects/create",
      outcome: "server_error",
    });
    console.error("Error while creating project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
