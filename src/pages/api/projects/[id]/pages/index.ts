import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { getDatabase } from "@/db/ports/database";
import { authorizeProject } from "@/db/projectAccess";
import { findProjectPageRows } from "@/db/projectPages";
import { toProjectSummary } from "@/db/projectResponse";
import type { PageRow } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { isEntityId } from "@/domain/ids";
import { createServerTiming } from "@/utils/server-timing";

interface ProjectPagesBody {
  readonly rev: number;
  readonly summary: Record<string, unknown>;
  readonly currentPageId: string | null;
  readonly pages: readonly PageRow[];
}

type ResponseData = { data: ProjectPagesBody } | { error: string };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  if (typeof id !== "string") {
    return res.status(400).json({ error: "Invalid or missing project id" });
  }
  if (!isEntityId(id)) {
    return res.status(404).json({ error: "Project not found" });
  }

  const timing = createServerTiming(res);
  try {
    const [access, project] = await timing.measure("project", () =>
      Promise.all([
        authorizeProject(req.userId, id, "view"),
        getDatabase().then((db) => db.projects.findById(id)),
      ]),
    );
    if (access.kind === "not-found" || project === null) {
      return res.status(404).json({ error: "Project not found" });
    }
    if (access.kind === "forbidden") {
      return res
        .status(403)
        .json({ error: "Not authorized to view this project" });
    }
    if (project.storage !== "nodes") {
      console.error("The project pages couldn't be read (not-nodes-storage)");
      return res.status(500).json({ error: "Internal Server Error" });
    }

    const pages = await timing.measure("rows", () => findProjectPageRows(id));
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    return res.status(200).json({
      data: {
        rev: project.rev,
        summary: toProjectSummary(project),
        currentPageId: project.currentPageId,
        pages,
      },
    });
  } catch (error) {
    console.error("Error while fetching the project pages:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
