import { isValidObjectId } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";
import { withAuth } from "@/db/middleware/auth";
import { authorizeProject } from "@/db/projectAccess";
import {
  findProjectPage,
  sendVerifiedProjectPage,
  type ProjectRevisionRow,
} from "@/db/projectPages";
import { Project } from "@/db/schemas/projects";
import type { WirePagePayload } from "@/editor/document";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";
import { parseRevParam } from "@/utils/public-project";
import { createServerTiming } from "@/utils/server-timing";

type ResponseData =
  | { data: WirePagePayload }
  | { error: string; rev: number }
  | { error: string };

function readProjectRevision(
  projectId: string,
): Promise<ProjectRevisionRow | null> {
  return Project.findById(projectId)
    .select({ rev: 1, storage: 1 })
    .lean<ProjectRevisionRow>()
    .exec();
}

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id, pageId, rev } = req.query;
  if (typeof id !== "string" || typeof pageId !== "string") {
    return res
      .status(400)
      .json({ error: "Missing or invalid page parameters" });
  }
  const expectedRev = parseRevParam(rev);
  if (expectedRev === null) {
    return res.status(400).json({ error: "Missing or invalid rev" });
  }
  if (!isValidObjectId(id)) {
    return res.status(404).json({ error: "Project not found" });
  }

  res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
  const timing = createServerTiming(res);
  try {
    const access = await timing.measure("auth", () =>
      authorizeProject(req.userId, id, "view"),
    );
    if (access.kind === "not-found") {
      return res.status(404).json({ error: "Project not found" });
    }
    if (access.kind === "forbidden") {
      return res
        .status(403)
        .json({ error: "Not authorized to view this project" });
    }

    const read = await findProjectPage(
      "private",
      access.projectId,
      pageId,
      expectedRev,
      () => readProjectRevision(access.projectId),
      timing,
    );
    if (read.kind === "moved") {
      return res
        .status(409)
        .json({ error: "The project has a newer revision", rev: read.rev });
    }
    if (read.kind === "not-found") {
      return res.status(404).json({ error: "Page not found" });
    }
    if (read.kind === "unreadable") {
      console.error("The project page couldn't be read (not-nodes-storage)");
      return res.status(500).json({ error: "Internal Server Error" });
    }
    return sendVerifiedProjectPage(res, read.page);
  } catch (error) {
    console.error("Error while fetching the project page:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
