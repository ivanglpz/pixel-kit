import { authedRoute } from "./middleware/route";
import { renameOrganizationReply, type RenameBody } from "./organizationRename";
import { sanitizeInput } from "@/utils/sanitize";

export const organizationRenameRoute = authedRoute<RenameBody>({
  method: "PUT",
  action: "renaming organization",
  handle: async (req, res) => {
    const reply = await renameOrganizationReply(
      req.userId,
      sanitizeInput(req.body ?? {}),
    );
    return res.status(reply.status).json(reply.body);
  },
});
