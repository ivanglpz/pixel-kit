import { withAuth } from "@/db/middleware/auth";
import { findMembership } from "@/db/organizationMembers";
import { importGuestProject } from "@/db/projectImport";
import {
  GUEST_IMPORT_MAX_NODES,
  parseGuestImportBody,
} from "@/domain/guest-import";
import { canManageProjects } from "@/domain/organization-permissions";
import { reportError } from "@/utils/report-error";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { projectId: string; droppedCount: number }
  | { error: string };

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const parsed = parseGuestImportBody(req.body, GUEST_IMPORT_MAX_NODES);
  switch (parsed.kind) {
    case "invalid":
      return res.status(400).json({ error: `Invalid body (${parsed.reason})` });
    case "too-large":
      return res.status(413).json({ error: "The project is too large" });
    case "valid":
      break;
  }

  try {
    const membership = await findMembership(
      req.userId,
      parsed.body.organizationId,
    );
    if (membership === null || !canManageProjects(membership.role)) {
      return res.status(403).json({
        error: "Not authorized to create projects in this organization",
      });
    }

    const result = await importGuestProject({
      userId: req.userId,
      body: parsed.body,
    });
    switch (result.kind) {
      case "created":
        return res.status(201).json({
          projectId: result.projectId,
          droppedCount: result.droppedCount,
        });
      case "existing":
        return res
          .status(200)
          .json({ projectId: result.projectId, droppedCount: 0 });
    }
  } catch (error) {
    reportError("Guest project import error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
