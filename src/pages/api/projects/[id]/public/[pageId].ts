import type { NextApiRequest, NextApiResponse } from "next";
import { findPublicPage } from "@/db/publicProjects";
import { sendVerifiedProjectPage } from "@/db/projectPages";
import type { WirePagePayload } from "@/editor/document";
import {
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_SHORT_CACHE_CONTROL,
} from "@/utils/cache-control";
import { parseRevParam, publicPagePath } from "@/domain/public-project";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { createServerTiming } from "@/utils/server-timing";

type ResponseData = { data: WirePagePayload } | { error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { id, pageId, rev } = sanitizeInput(req.query);
  if (typeof id !== "string" || typeof pageId !== "string") {
    res.status(400).json({ error: "Missing or invalid page parameters" });
    return;
  }

  const timing = createServerTiming(res);
  try {
    const read = await findPublicPage(id, pageId, parseRevParam(rev), timing);
    if (read.kind === "moved") {
      res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
      res.redirect(307, publicPagePath(id, pageId, read.rev));
      return;
    }
    if (read.kind === "not-found") {
      res.setHeader("Cache-Control", PUBLIC_SHORT_CACHE_CONTROL);
      res.status(404).json({ error: "Public page not found" });
      return;
    }
    if (read.kind === "unreadable") {
      console.error("The public project page couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    sendVerifiedProjectPage(res, read.page);
  } catch (error) {
    reportError("Public project page error:", error);
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
