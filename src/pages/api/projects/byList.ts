import { authedRoute } from "@/db/middleware/route";
import { findMembership } from "@/db/organizationMembers";
import { getDatabase } from "@/db/ports/database";
import { toProjectResponse } from "@/db/projectResponse";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<{
  message: string;
  data: readonly Record<string, unknown>[];
}>({
  method: "GET",
  action: "fetching projects",
  handle: async (req, res) => {
    const { organizationId } = sanitizeInput(req.query);
    if (!organizationId || typeof organizationId !== "string") {
      return res
        .status(400)
        .json({ error: "Invalid or missing organizationId" });
    }

    const membership = await findMembership(req.userId, organizationId);
    if (membership === null) {
      return res.status(403).json({
        error: "Not authorized to view projects from this organization",
      });
    }

    const db = await getDatabase();
    const projects = await db.projects.listByOrganization(
      membership.organizationId,
      { nameContains: null, limit: null, offset: 0 },
    );
    return res.status(200).json({
      message: "Projects retrieved successfully",
      data: projects.map(toProjectResponse),
    });
  },
});
