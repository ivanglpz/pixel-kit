import { captureServerEvent } from "@/analytics/server";
import { readClientIp } from "@/analytics/client-ip";
import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { remixPublicProject } from "@/db/projectCopy";
import { canManageProjects } from "@/domain/organization-permissions";
import { reportError } from "@/utils/report-error";
import { isEntityId } from "@/domain/ids";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: Record<string, unknown> } | { error: string };

function readEntityId(value: unknown): string | null {
  return isEntityId(value) ? value : null;
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = sanitizeInput(req.body ?? {});
  const projectId = readEntityId(body.id);
  const organizationId = readEntityId(body.organizationId);
  if (projectId === null || organizationId === null) {
    return res
      .status(400)
      .json({ error: "Invalid or missing project or organization id" });
  }

  try {
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageProjects(membership.role)) {
      return res
        .status(403)
        .json({ error: "Not authorized to create projects here" });
    }

    const result = await remixPublicProject({
      projectId,
      organizationId,
      userId: req.userId,
    });
    if (result.kind === "not-found") {
      return res.status(404).json({ error: "Public project not found" });
    }
    await captureServerEvent(
      "design_created",
      req.userId,
      readClientIp(req.headers),
      { source: "remix" },
    );

    return res.status(201).json({ data: result.project });
  } catch (error) {
    reportError("Error while remixing project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
