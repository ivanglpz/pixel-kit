import { findProjectAssetAccess } from "@/db/assetAccess";
import { uploadProjectAsset } from "@/db/assets";
import { withAuth } from "@/db/middleware/auth";
import { emitPostHogLog } from "@/lib/posthog-logs";
import {
  validateAssetUpload,
  ASSET_MAX_BYTES,
  type AssetSummary,
  type AssetUploadErrorReason,
} from "@/utils/assets";
import { parseMultipartForm, readFormField } from "@/utils/parse-form";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: false,
  },
};

type ResponseData =
  | { asset: AssetSummary }
  | { error: string; reason: AssetUploadErrorReason | "method-not-allowed" };

async function handler(
  req: NextApiRequest & { userId: string },
  res: NextApiResponse<ResponseData>,
) {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ error: "Method not allowed", reason: "method-not-allowed" });
  }

  try {
    const form = await parseMultipartForm(req, {
      maxFileSize: ASSET_MAX_BYTES,
    });
    if (form.kind === "failed") {
      return form.reason === "too-large"
        ? res
            .status(400)
            .json({ error: "The image is too large", reason: "too-large" })
        : res.status(400).json({
            error: "The form couldn't be read",
            reason: "unreadable-form",
          });
    }

    const file = form.files.image?.[0];
    if (file === undefined) {
      return res
        .status(400)
        .json({ error: "No image file found", reason: "missing-file" });
    }

    const projectId = readFormField(form.fields, "projectId");
    if (projectId === null) {
      return res
        .status(400)
        .json({ error: "Missing projectId", reason: "missing-project" });
    }

    const found = await findProjectAssetAccess(req.userId, projectId);
    if (found.kind === "not-found") {
      return res
        .status(404)
        .json({ error: "Project not found", reason: "project-not-found" });
    }
    if (found.access.kind !== "member" || !found.access.canWrite) {
      return res
        .status(403)
        .json({ error: "Not authorized", reason: "forbidden" });
    }

    const validation = validateAssetUpload({
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });
    if (validation.kind === "invalid") {
      return res
        .status(400)
        .json({ error: "Invalid image", reason: validation.reason });
    }

    const outcome = await uploadProjectAsset({
      project: found.project,
      userId: req.userId,
      file: {
        filePath: file.filepath,
        name:
          file.originalFilename === null
            ? file.newFilename
            : file.originalFilename,
      },
    });
    if (outcome.kind === "unsupported-type") {
      return res.status(400).json({
        error: "Use a PNG, JPEG, WebP or GIF image.",
        reason: "unsupported-type",
      });
    }
    if (outcome.kind === "failed") {
      emitPostHogLog("error", "asset upload completed", {
        endpoint: "/api/assets/upload",
        outcome: outcome.reason,
      });
      return outcome.reason === "timeout"
        ? res
            .status(504)
            .json({ error: "The upload timed out", reason: "timeout" })
        : res.status(502).json({
            error: "The storage provider failed",
            reason: "provider-failed",
          });
    }

    emitPostHogLog("info", "asset upload completed", {
      endpoint: "/api/assets/upload",
      outcome: "created",
    });
    return res.status(201).json({ asset: outcome.asset });
  } catch (error) {
    emitPostHogLog("error", "asset upload completed", {
      endpoint: "/api/assets/upload",
      outcome: "server_error",
    });
    console.error("Asset upload error:", error);
    return res.status(500).json({
      error: "The image couldn't be uploaded",
      reason: "server-error",
    });
  }
}

export default withAuth(handler);
