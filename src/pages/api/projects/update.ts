import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { getDatabase } from "@/db/ports/database";
import type { ProjectDetailsPatch } from "@/db/ports/records";
import type { IProjectSaved } from "@/domain/types";
import { findProjectOrganizationId } from "@/db/projectAccess";
import { toProjectSaved } from "@/db/projectResponse";
import { isEntityId } from "@/domain/ids";
import { canManageProjects } from "@/domain/organization-permissions";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: IProjectSaved }
  | { error: string };

function readFilledText(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function readDetailsPatch(
  body: Readonly<Record<string, unknown>>,
): ProjectDetailsPatch {
  return {
    name: readFilledText(body.name),
    previewUrl: readFilledText(body.previewUrl),
    isPublic: typeof body.isPublic === "boolean" ? body.isPublic : null,
  };
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = sanitizeInput(req.body);
  const { _id } = body;

  if (!isEntityId(_id)) {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }

  try {
    const organizationId = await findProjectOrganizationId(_id);
    if (organizationId === null) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageProjects(membership.role)) {
      return res.status(403).json({
        error: "Not authorized to update projects in this organization",
      });
    }

    const db = await getDatabase();
    const updatedProject = await db.projects.updateDetails(
      _id,
      readDetailsPatch(body),
    );

    if (updatedProject === null) {
      return res.status(404).json({ error: "Project not found" });
    }

    return res.status(200).json({
      message: "Project updated successfully",
      data: toProjectSaved(
        updatedProject.id,
        updatedProject.rev,
        updatedProject.updatedAt,
      ),
    });
  } catch (error) {
    console.error("Error while updating project:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
