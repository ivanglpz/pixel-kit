import { authedRoute } from "@/db/middleware/route";
import { findMembership } from "@/db/organizationMembers";
import { findProjectOrganizationId } from "@/db/projectAccess";
import { deleteProjectWithDocuments } from "@/db/projectDeletion";
import { canManageProjects } from "@/domain/organization-permissions";
import { isEntityId } from "@/domain/ids";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<{ message: string; data: { id: string } }>({
  method: "DELETE",
  action: "deleting project",
  handle: async (req, res) => {
    const { id } = sanitizeInput(req.query);
    if (!isEntityId(id)) {
      return res.status(400).json({ error: "Invalid or missing project id" });
    }

    const organizationId = await findProjectOrganizationId(id);
    if (organizationId === null) {
      return res.status(404).json({ error: "Project not found" });
    }

    const membership = await findMembership(req.userId, organizationId);
    if (membership === null || !canManageProjects(membership.role)) {
      return res
        .status(403)
        .json({ error: "Not authorized to delete this project" });
    }

    await deleteProjectWithDocuments(id);
    return res.status(200).json({
      message: "Project deleted successfully",
      data: { id },
    });
  },
});
