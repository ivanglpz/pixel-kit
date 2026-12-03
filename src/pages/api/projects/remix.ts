import { captureServerEvent } from "@/analytics/server";
import { readClientIp } from "@/analytics/client-ip";
import { authedRoute } from "@/db/middleware/route";
import { remixPublicProject } from "@/db/projectCopy";
import { canManageProjectsIn } from "@/db/projectManagerAccess";
import { isEntityId } from "@/domain/ids";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<{ data: Record<string, unknown> }>({
  method: "POST",
  action: "remixing project",
  handle: async (req, res) => {
    const { id: projectId, organizationId } = sanitizeInput(req.body ?? {});
    if (!isEntityId(projectId) || !isEntityId(organizationId)) {
      return res
        .status(400)
        .json({ error: "Invalid or missing project or organization id" });
    }

    if (!(await canManageProjectsIn(req.userId, organizationId))) {
      return res
        .status(403)
        .json({ error: "Not authorized to create projects here" });
    }

    const result = await remixPublicProject({
      projectId,
      organizationId,
      userId: req.userId,
    });
    if (result.kind === "not-found") {
      return res.status(404).json({ error: "Public project not found" });
    }
    await captureServerEvent(
      "design_created",
      req.userId,
      readClientIp(req.headers),
      { source: "remix" },
    );
    return res.status(201).json({ data: result.project });
  },
});
