import { withAuth } from "@/db/middleware/auth";
import { removeAvatar, setAvatar } from "@/db/userAccount";
import { ACCOUNT_LIMITS, validateAvatarFile } from "@/domain/account";
import type { File } from "formidable";
import { IncomingForm } from "formidable";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = {
  api: {
    bodyParser: false,
  },
};

type ResponseData =
  | { message: string; url: string }
  | { message: string }
  | { error: string };

type ParsedImage =
  | { readonly kind: "file"; readonly file: File }
  | { readonly kind: "missing" }
  | { readonly kind: "unreadable" };

type AuthenticatedRequest = NextApiRequest & { userId: string };

const FORM_FIELD_NAME = "image";

function parseImage(req: NextApiRequest): Promise<ParsedImage> {
  const form = new IncomingForm({
    keepExtensions: true,
    maxFiles: 1,
    maxFileSize: ACCOUNT_LIMITS.avatarMaxBytes,
  });

  return new Promise((resolve) => {
    form.parse(req, (error, _fields, files) => {
      if (error) {
        resolve({ kind: "unreadable" });
        return;
      }
      const file = files[FORM_FIELD_NAME]?.[0] ?? null;
      resolve(file === null ? { kind: "missing" } : { kind: "file", file });
    });
  });
}

async function uploadPhoto(
  req: AuthenticatedRequest,
  res: NextApiResponse<ResponseData>,
) {
  const parsed = await parseImage(req);
  if (parsed.kind === "unreadable") {
    return res.status(400).json({ error: "The image could not be read" });
  }
  if (parsed.kind === "missing") {
    return res.status(400).json({ error: "No image file found" });
  }
  const { file } = parsed;

  const fileError = validateAvatarFile({
    type: file.mimetype,
    size: file.size,
  });
  if (fileError !== null) {
    return res.status(400).json({ error: fileError });
  }

  try {
    const url = await setAvatar(req.userId, file.filepath);
    if (url === null) {
      return res.status(404).json({ error: "User not found" });
    }

    return res
      .status(200)
      .json({ message: "Profile photo updated successfully", url });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(502).json({ error: "Error uploading profile image" });
  }
}

async function deletePhoto(
  req: AuthenticatedRequest,
  res: NextApiResponse<ResponseData>,
) {
  try {
    const wasRemoved = await removeAvatar(req.userId);
    if (!wasRemoved) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.status(200).json({ message: "Profile photo removed" });
  } catch (error) {
    console.error("Error while removing the photo:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}

async function handler(
  req: AuthenticatedRequest,
  res: NextApiResponse<ResponseData>,
) {
  if (req.method === "POST") return uploadPhoto(req, res);
  if (req.method === "DELETE") return deletePhoto(req, res);
  return res.status(405).json({ error: "Method not allowed" });
}

export default withAuth(handler);
