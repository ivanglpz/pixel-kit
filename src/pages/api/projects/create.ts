import { captureServerEvent } from "@/analytics/server";
import { readClientIp } from "@/analytics/client-ip";
import { authedRoute } from "@/db/middleware/route";
import { createProjectWithFirstPage } from "@/db/projectCreation";
import { canManageProjectsIn } from "@/db/projectManagerAccess";
import { withoutProjectData } from "@/db/projectResponse";
import { sanitizeInput } from "@/utils/sanitize";

export default authedRoute<{ message: string; data: Record<string, unknown> }>({
  method: "POST",
  action: "creating project",
  handle: async (req, res) => {
    const { name, organization } = sanitizeInput(req.body);
    if (!name || !organization) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!(await canManageProjectsIn(req.userId, organization))) {
      return res.status(403).json({
        error: "Not authorized to create projects in this organization",
      });
    }

    const created = await createProjectWithFirstPage({
      name,
      organizationId: organization,
      userId: req.userId,
    });
    await captureServerEvent(
      "design_created",
      req.userId,
      readClientIp(req.headers),
      { source: "editor" },
    );

    return res.status(201).json({
      message: "Project created successfully",
      data: withoutProjectData(created.project),
    });
  },
});
