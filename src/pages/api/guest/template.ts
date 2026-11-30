import { DB_CONNECT } from "@/db/mongodb";
import { readProjectDocumentState } from "@/db/projectDocument";
import { Project } from "@/db/schemas/projects";
import type { ProjectStorage } from "@/db/schemas/projects";
import { serializeProject, type SerializedProject } from "@/editor/document";
import {
  GUEST_TEMPLATE_CACHE_CONTROL,
  PRIVATE_NO_STORE_CACHE_CONTROL,
  PUBLIC_MISSING_CACHE_CONTROL,
} from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import { NO_SERVER_TIMING } from "@/utils/server-timing";
import { isValidObjectId } from "mongoose";
import type { NextApiRequest, NextApiResponse } from "next";

type ResponseData =
  | { name: string; document: SerializedProject }
  | { error: string };

interface TemplateSource {
  readonly _id: unknown;
  readonly name: string;
  readonly storage?: ProjectStorage;
  readonly currentPageId?: string | null;
}

function readTemplateId(): string | null {
  const templateId = process.env.PROJECT_TEMPLATE;
  return typeof templateId === "string" && isValidObjectId(templateId)
    ? templateId
    : null;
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
    await DB_CONNECT();
    const template = await Project.findById(templateId)
      .select("name storage currentPageId")
      .lean<TemplateSource>();
    if (template === null) {
      res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Template not found" });
      return;
    }
    const read = await readProjectDocumentState(template, NO_SERVER_TIMING);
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
