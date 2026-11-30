import { findProjectAssetAccess } from "@/db/assetAccess";
import { saveProjectThumbnail } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import { readAssetMimeType } from "@/domain/assets";
import { parseMultipartForm, readFormField } from "@/utils/parse-form";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: false,
  },
};

const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;

type SuccessResponse = {
  message: string;
  data: {
    url: string;
    width: number;
    height: number;
    name: string;
  };
};

type ErrorResponse = {
  error: string;
};

type ResponseData = SuccessResponse | ErrorResponse;

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const form = await parseMultipartForm(req, {
      maxFileSize: THUMBNAIL_MAX_BYTES,
    });
    if (form.kind === "failed") {
      return res.status(400).json({ error: "Error parsing form data" });
    }

    const file = form.files.image?.[0];
    if (file === undefined) {
      return res.status(400).json({ error: "No image file found" });
    }

    const projectId = readFormField(form.fields, "projectId");
    if (projectId === null) {
      return res.status(400).json({ error: "Missing projectId" });
    }

    const found = await findProjectAssetAccess(req.userId, projectId);
    if (found.kind === "not-found") {
      return res.status(404).json({ error: "Project not found" });
    }
    if (found.access.kind !== "member" || !found.access.canWrite) {
      return res.status(403).json({ error: "Not authorized" });
    }

    if (readAssetMimeType(file.mimetype) === null || file.size === 0) {
      return res.status(400).json({ error: "Invalid image" });
    }

    const outcome = await saveProjectThumbnail({
      project: found.project,
      userId: req.userId,
      file: { filePath: file.filepath, name: "preview" },
    });
    if (outcome.kind === "unsupported-type") {
      return res.status(400).json({ error: "Invalid image" });
    }
    if (outcome.kind === "failed") {
      return res.status(502).json({ error: "Error uploading preview image" });
    }

    return res.status(200).json({
      message: "Preview image uploaded successfully",
      data: outcome.thumbnail,
    });
  } catch (error) {
    console.error("Preview upload error:", error);
    return res.status(500).json({ error: "Error uploading preview image" });
  }
}

export default withAuth(handler);
