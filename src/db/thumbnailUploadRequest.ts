import { readAssetMimeType, type ProjectThumbnail } from "@/domain/assets";
import { parseMultipartForm, readFormField } from "@/utils/parse-form";
import type { NextApiRequest } from "next";
import { findProjectAssetAccess } from "./assetAccess";
import { saveProjectThumbnail } from "./assets";

const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024;

export type ThumbnailRequestResult =
  | { readonly kind: "saved"; readonly thumbnail: ProjectThumbnail }
  | {
      readonly kind: "rejected";
      readonly status: number;
      readonly error: string;
    };

function rejected(status: number, error: string): ThumbnailRequestResult {
  return { kind: "rejected", status, error };
}

type ParsedForm = Extract<
  Awaited<ReturnType<typeof parseMultipartForm>>,
  { kind: "parsed" }
>;
type ThumbnailForm =
  | {
      readonly kind: "ok";
      readonly file: NonNullable<ParsedForm["files"]["image"]>[number];
      readonly projectId: string;
    }
  | ThumbnailRequestResult;

async function readThumbnailForm(req: NextApiRequest): Promise<ThumbnailForm> {
  const form = await parseMultipartForm(req, {
    maxFileSize: THUMBNAIL_MAX_BYTES,
  });
  if (form.kind === "failed") return rejected(400, "Error parsing form data");
  const file = form.files.image?.[0];
  if (file === undefined) return rejected(400, "No image file found");
  const projectId = readFormField(form.fields, "projectId");
  return projectId === null
    ? rejected(400, "Missing projectId")
    : { kind: "ok", file, projectId };
}

export async function receiveThumbnailUpload(
  req: NextApiRequest,
  userId: string,
): Promise<ThumbnailRequestResult> {
  const read = await readThumbnailForm(req);
  if (read.kind !== "ok") return read;
  const { file, projectId } = read;

  const found = await findProjectAssetAccess(userId, projectId);
  if (found.kind === "not-found") return rejected(404, "Project not found");
  if (found.access.kind !== "member" || !found.access.canWrite) {
    return rejected(403, "Not authorized");
  }
  if (readAssetMimeType(file.mimetype) === null || file.size === 0) {
    return rejected(400, "Invalid image");
  }

  const outcome = await saveProjectThumbnail({
    project: found.project,
    userId,
    file: { filePath: file.filepath, name: "preview" },
  });
  if (outcome.kind === "unsupported-type")
    return rejected(400, "Invalid image");
  return outcome.kind === "failed"
    ? rejected(502, "Error uploading preview image")
    : { kind: "saved", thumbnail: outcome.thumbnail };
}
