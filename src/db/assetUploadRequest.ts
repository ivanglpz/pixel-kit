import {
  ASSET_MAX_BYTES,
  validateAssetUpload,
  type AssetSummary,
} from "@/domain/assets";
import { parseMultipartForm, readFormField } from "@/utils/parse-form";
import type { NextApiRequest } from "next";
import { findProjectAssetAccess } from "./assetAccess";
import { uploadProjectAsset, type AssetUploadOutcome } from "./assets";

export type AssetUploadRequestResult =
  | { readonly kind: "uploaded"; readonly asset: AssetSummary }
  | {
      readonly kind: "rejected";
      readonly status: number;
      readonly error: string;
      readonly reason: string;
    };

function rejected(
  status: number,
  error: string,
  reason: string,
): AssetUploadRequestResult {
  return { kind: "rejected", status, error, reason };
}

interface ParsedUpload {
  readonly filePath: string;
  readonly name: string;
  readonly mimeType: string | null;
  readonly sizeBytes: number;
  readonly projectId: string;
}

async function readUpload(
  req: NextApiRequest,
): Promise<ParsedUpload | AssetUploadRequestResult> {
  const form = await parseMultipartForm(req, { maxFileSize: ASSET_MAX_BYTES });
  if (form.kind === "failed") {
    return form.reason === "too-large"
      ? rejected(400, "The image is too large", "too-large")
      : rejected(400, "The form couldn't be read", "unreadable-form");
  }
  const file = form.files.image?.[0];
  if (file === undefined) {
    return rejected(400, "No image file found", "missing-file");
  }
  const projectId = readFormField(form.fields, "projectId");
  return projectId === null
    ? rejected(400, "Missing projectId", "missing-project")
    : {
        filePath: file.filepath,
        name: file.originalFilename ?? file.newFilename,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        projectId,
      };
}

async function storeUpload(
  upload: ParsedUpload,
  userId: string,
): Promise<AssetUploadRequestResult> {
  const found = await findProjectAssetAccess(userId, upload.projectId);
  if (found.kind === "not-found") {
    return rejected(404, "Project not found", "project-not-found");
  }
  if (found.access.kind !== "member" || !found.access.canWrite) {
    return rejected(403, "Not authorized", "forbidden");
  }
  const validation = validateAssetUpload({
    mimeType: upload.mimeType,
    sizeBytes: upload.sizeBytes,
  });
  if (validation.kind === "invalid") {
    return rejected(400, "Invalid image", validation.reason);
  }
  const outcome = await uploadProjectAsset({
    project: found.project,
    userId,
    file: {
      filePath: upload.filePath,
      name: upload.name,
    },
  });
  return outcome.kind === "uploaded"
    ? { kind: "uploaded", asset: outcome.asset }
    : rejectedUpload(outcome);
}

function rejectedUpload(
  outcome: Exclude<AssetUploadOutcome, { kind: "uploaded" }>,
): AssetUploadRequestResult {
  if (outcome.kind === "unsupported-type") {
    return rejected(
      400,
      "Use a PNG, JPEG, WebP or GIF image.",
      "unsupported-type",
    );
  }
  return outcome.reason === "timeout"
    ? rejected(504, "The upload timed out", "timeout")
    : rejected(502, "The storage provider failed", "provider-failed");
}

function isParsed(
  value: ParsedUpload | AssetUploadRequestResult,
): value is ParsedUpload {
  return "filePath" in value;
}

export async function receiveAssetUpload(
  req: NextApiRequest,
  userId: string,
): Promise<AssetUploadRequestResult> {
  const upload = await readUpload(req);
  return isParsed(upload) ? storeUpload(upload, userId) : upload;
}
