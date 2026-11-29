import { isValidObjectId } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { authorizeProject } from "@/db/projectAccess";
import { readProjectRows, resolveStoredRev } from "@/db/projectDocument";
import { Project } from "@/db/schemas/projects";
import type { IProject } from "@/db/schemas/types";
import { rowsToWireProject, type WireProject } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { createServerTiming } from "@/utils/server-timing";

type StoredProject = Omit<IProject, "data" | "rev"> & {
  readonly rev?: number;
  readonly currentPageId?: string | null;
};

interface ProjectDocumentBody {
  readonly rev: number;
  readonly summary: Omit<IProject, "data">;
  readonly document: WireProject;
  readonly droppedCount: number;
}

type ResponseData = { data: ProjectDocumentBody } | { error: string };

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
  if (!isValidObjectId(id)) {
    return res.status(404).json({ error: "Project not found" });
  }

  const timing = createServerTiming(res);
  try {
    const [access, project] = await timing.measure("project", () =>
      Promise.all([
        authorizeProject(req.userId, id, "view"),
        Project.findById(id).select("-data").lean<StoredProject>(),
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

    const read = await readProjectRows(project, timing);
    if (read.kind === "unreadable") {
      console.error(`The project data couldn't be read (${read.reason})`);
      return res.status(500).json({ error: "Internal Server Error" });
    }

    const document = await timing.measure("wire", () =>
      rowsToWireProject(read.rows, read.currentPageId),
    );
    const rev = resolveStoredRev(project);
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    return res.status(200).json({
      data: {
        rev,
        summary: { ...project, rev },
        document,
        droppedCount: read.droppedCount,
      },
    });
  } catch (error) {
    console.error("Error while fetching the project document:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
