import { authedRoute } from "@/db/middleware/route";
import { findMembership } from "@/db/organizationMembers";
import { deleteOrganizationWithProjects } from "@/db/organizationDeletion";
import type { OrganizationResponse } from "@/db/organizations";
import { canDeleteOrganization } from "@/domain/organization-permissions";

export default authedRoute<{ message: string; data: OrganizationResponse }>({
  method: "DELETE",
  action: "deleting organization",
  handle: async (req, res) => {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: "Missing required field: id" });
    }

    const membership = await findMembership(req.userId, id);
    const deletedOrganization =
      membership !== null && canDeleteOrganization(membership.role)
        ? await deleteOrganizationWithProjects(membership.organizationId)
        : null;
    if (!deletedOrganization) {
      return res
        .status(404)
        .json({ error: "Organization not found or not authorized" });
    }

    return res.status(200).json({
      message: "Organization and its projects deleted successfully",
      data: deletedOrganization,
    });
  },
});
