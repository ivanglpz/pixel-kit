import { isValidObjectId } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { authorizeProject } from "@/db/projectAccess";
import { resolveStoredRev } from "@/db/projectDocument";
import { findProjectPageRows } from "@/db/projectPages";
import { Project, type ProjectStorage } from "@/db/schemas/projects";
import type { IProject } from "@/db/schemas/types";
import type { PageRow } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { createServerTiming } from "@/utils/server-timing";

const SUMMARY_FIELDS =
  "name isPublic organization previewUrl createdBy rev version mode createdAt updatedAt storage currentPageId";

type StoredProject = Omit<IProject, "rev"> & {
  readonly rev?: number;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
};

interface ProjectPagesBody {
  readonly rev: number;
  readonly summary: IProject;
  readonly currentPageId: string | null;
  readonly pages: readonly PageRow[];
}

type ResponseData = { data: ProjectPagesBody } | { error: string };

function toSummary(project: StoredProject, rev: number): IProject {
  return {
    _id: project._id,
    name: project.name,
    isPublic: project.isPublic === true,
    organization: project.organization,
    previewUrl: project.previewUrl,
    createdBy: project.createdBy,
    rev,
    version: project.version,
    mode: project.mode,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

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
        Project.findById(id).select(SUMMARY_FIELDS).lean<StoredProject>(),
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
    const rev = resolveStoredRev(project);
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    return res.status(200).json({
      data: {
        rev,
        summary: toSummary(project, rev),
        currentPageId:
          typeof project.currentPageId === "string"
            ? project.currentPageId
            : null,
        pages,
      },
    });
  } catch (error) {
    console.error("Error while fetching the project pages:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
