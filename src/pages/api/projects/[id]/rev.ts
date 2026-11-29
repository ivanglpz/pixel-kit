import { withAuth } from "@/db/middleware/auth";
import { authorizeProject } from "@/db/projectAccess";
import { findProjectRevision } from "@/db/projectRevision";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData = { data: { rev: number } } | { error: string };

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

  try {
    const access = await authorizeProject(req.userId, id, "view");
    if (access.kind === "not-found") {
      return res.status(404).json({ error: "Project not found" });
    }
    if (access.kind === "forbidden") {
      return res
        .status(403)
        .json({ error: "Not authorized to view this project" });
    }

    const rev = await findProjectRevision(access.projectId);
    if (rev === null) {
      return res.status(404).json({ error: "Project not found" });
    }

    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ data: { rev } });
  } catch (error) {
    console.error("Error while reading the project revision:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

export default withAuth(handler);
