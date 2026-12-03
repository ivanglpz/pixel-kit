import { authedRoute } from "@/db/middleware/route";
import {
  renameOwnedOrganization,
  type OrganizationResponse,
} from "@/db/organizations";

export default authedRoute<{ message: string; data: OrganizationResponse }>({
  method: "PUT",
  action: "updating organization",
  handle: async (req, res) => {
    const { id, name } = req.body;
    if (!id || !name) {
      return res
        .status(400)
        .json({ error: "Missing required fields: id and name" });
    }

    const updatedOrganization = await renameOwnedOrganization(
      id,
      req.userId,
      name,
    );
    if (!updatedOrganization) {
      return res
        .status(404)
        .json({ error: "Organization not found or not authorized" });
    }

    return res.status(200).json({
      message: "Organization updated successfully",
      data: updatedOrganization,
    });
  },
});
