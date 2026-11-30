import type { NextApiRequest, NextApiResponse } from "next";
import { findPublicProjectIndex } from "@/db/publicProjects";
import {
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_SHORT_CACHE_CONTROL,
} from "@/utils/cache-control";
import type { PublicProjectIndex } from "@/domain/public-project";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { createServerTiming } from "@/utils/server-timing";

type ResponseData = { data: PublicProjectIndex } | { error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { id } = sanitizeInput(req.query);
  if (typeof id !== "string") {
    res.status(400).json({ error: "Missing or invalid project id" });
    return;
  }

  const timing = createServerTiming(res);
  try {
    const read = await findPublicProjectIndex(id, timing);
    if (read.kind === "not-found") {
      res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
      res.status(404).json({ error: "Public project not found" });
      return;
    }
    if (read.kind === "unreadable") {
      console.error("The public project index couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
    res.status(200).json({ data: read.index });
  } catch (error) {
    reportError("Public project index error:", error);
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
