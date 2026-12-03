import { ACCOUNT_LIMITS, validateAvatarFile } from "@/domain/account";
import { IncomingForm, type File } from "formidable";
import type { NextApiRequest } from "next";
import { removeAvatar, setAvatar } from "./userAccount";

export type AvatarBody =
  | { readonly message: string; readonly url: string }
  | { readonly message: string }
  | { readonly error: string };

export interface AvatarReply {
  readonly status: number;
  readonly body: AvatarBody;
}

type ParsedImage =
  | { readonly kind: "file"; readonly file: File }
  | { readonly kind: "missing" }
  | { readonly kind: "unreadable" };

const FORM_FIELD_NAME = "image";

function failure(status: number, error: string): AvatarReply {
  return { status, body: { error } };
}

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

interface AvatarFile {
  readonly mimetype: string | null;
  readonly size: number;
  readonly filepath: string;
}

async function storeAvatar(
  userId: string,
  file: AvatarFile,
): Promise<AvatarReply> {
  const fileError = validateAvatarFile({
    type: file.mimetype,
    size: file.size,
  });
  if (fileError !== null) return failure(400, fileError);
  const url = await setAvatar(userId, file.filepath);
  return url === null
    ? failure(404, "User not found")
    : {
        status: 200,
        body: { message: "Profile photo updated successfully", url },
      };
}

export async function uploadAvatar(
  req: NextApiRequest,
  userId: string,
): Promise<AvatarReply> {
  const parsed = await parseImage(req);
  if (parsed.kind === "unreadable") {
    return failure(400, "The image could not be read");
  }
  if (parsed.kind === "missing") return failure(400, "No image file found");
  return storeAvatar(userId, parsed.file);
}

export async function deleteAvatar(userId: string): Promise<AvatarReply> {
  const wasRemoved = await removeAvatar(userId);
  return wasRemoved
    ? { status: 200, body: { message: "Profile photo removed" } }
    : failure(404, "User not found");
}
