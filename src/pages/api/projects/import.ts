import { authedRoute } from "@/db/middleware/route";
import { importGuestProject } from "@/db/projectImport";
import { canManageProjectsIn } from "@/db/projectManagerAccess";
import {
  GUEST_IMPORT_MAX_NODES,
  parseGuestImportBody,
} from "@/domain/guest-import";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

export default authedRoute<{ projectId: string; droppedCount: number }>({
  method: "POST",
  action: "importing guest project",
  handle: async (req, res) => {
    const parsed = parseGuestImportBody(req.body, GUEST_IMPORT_MAX_NODES);
    if (parsed.kind === "invalid") {
      return res.status(400).json({ error: `Invalid body (${parsed.reason})` });
    }
    if (parsed.kind === "too-large") {
      return res.status(413).json({ error: "The project is too large" });
    }

    const { body } = parsed;
    if (!(await canManageProjectsIn(req.userId, body.organizationId))) {
      return res.status(403).json({
        error: "Not authorized to create projects in this organization",
      });
    }

    const result = await importGuestProject({ userId: req.userId, body });
    return result.kind === "created"
      ? res.status(201).json({
          projectId: result.projectId,
          droppedCount: result.droppedCount,
        })
      : res.status(200).json({ projectId: result.projectId, droppedCount: 0 });
  },
});
