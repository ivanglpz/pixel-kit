import { projectTemplateId } from "@/config/env";
import { getDatabase } from "@/db/ports/database";
import { readDocumentState } from "@/db/projectDocument";
import { serializeProject, type SerializedProject } from "@/editor/document";
import {
  GUEST_TEMPLATE_CACHE_CONTROL,
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_MISSING_CACHE_CONTROL,
} from "@/utils/cache-control";
import { isEntityId } from "@/domain/ids";
import { reportError } from "@/utils/report-error";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { name: string; document: SerializedProject }
  | { error: string };

function readTemplateId(): string | null {
  const templateId = projectTemplateId();
  return isEntityId(templateId) ? templateId : null;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const templateId = readTemplateId();
  if (templateId === null) {
    res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
    res.status(404).json({ error: "Template not configured" });
    return;
  }

  try {
    const db = await getDatabase();
    const template = await db.projects.findById(templateId);
    if (template === null) {
      res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Template not found" });
      return;
    }
    const read = await readDocumentState(template, NO_SERVER_TIMING);
    if (read.kind === "unreadable") {
      console.error("The guest template couldn't be read");
      res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
      res.status(500).json({ error: "Internal Server Error" });
      return;
    }
    res.setHeader("Cache-Control", GUEST_TEMPLATE_CACHE_CONTROL);
    res
      .status(200)
      .json({ name: template.name, document: serializeProject(read.doc) });
  } catch (error) {
    reportError("Guest template error:", error);
    res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
