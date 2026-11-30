import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { getDatabase } from "@/db/ports/database";
import { toProjectResponse } from "@/db/projectResponse";
import { sanitizeInput } from "@/utils/sanitize";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: readonly Record<string, unknown>[] }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { organizationId } = sanitizeInput(req.query);
  if (!organizationId || typeof organizationId !== "string") {
    return res.status(400).json({ error: "Invalid or missing organizationId" });
  }

  try {
    const membership = await findMembership(req.userId, organizationId);
    if (membership === null) {
      return res.status(403).json({
        error: "Not authorized to view projects from this organization",
      });
    }

    const db = await getDatabase();
    const projects = await db.projects.listByOrganization(
      membership.organizationId,
      {
        nameContains: null,
        limit: null,
        offset: 0,
      },
    );

    return res.status(200).json({
      message: "Projects retrieved successfully",
      data: projects.map(toProjectResponse),
    });
  } catch (error) {
    console.error("Error while fetching projects:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
