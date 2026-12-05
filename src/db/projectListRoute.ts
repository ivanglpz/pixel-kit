import { sanitizeInput } from "@/utils/sanitize";
import { authedRoute } from "./middleware/route";
import { findMembership } from "./organizationMembers";
import { listOrganizationProjects } from "./projectList";

export const projectListRoute = authedRoute<{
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

    return res.status(200).json({
      message: "Projects retrieved successfully",
      data: await listOrganizationProjects(membership.organizationId),
    });
  },
});
