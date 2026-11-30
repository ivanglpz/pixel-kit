import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { deleteOrganizationWithProjects } from "@/db/organizationDeletion";
import type { OrganizationResponse } from "@/db/organizations";
import { canDeleteOrganization } from "@/domain/organization-permissions";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { message: string; data: OrganizationResponse | null }
  | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Missing required field: id" });
  }

  try {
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
  } catch (error) {
    console.error("Error while deleting organization:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
