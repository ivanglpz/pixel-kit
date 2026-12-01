export const ACCOUNT_LIMITS = {
  fullNameMax: 60,
  avatarMaxBytes: 5 * 1024 * 1024,
  avatarMaxSidePx: 1024,
} as const;

export const AVATAR_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const AVATAR_FILE_ERROR = "Use a PNG, JPEG, WebP or GIF up to 5 MB.";

export const FULL_NAME_ERROR = `Enter a name between 1 and ${ACCOUNT_LIMITS.fullNameMax} characters`;

export function validateFullName(value: string): string | null {
  const length = value.trim().length;
  if (length < 1 || length > ACCOUNT_LIMITS.fullNameMax) {
    return FULL_NAME_ERROR;
  }
  return null;
}

export function validateAvatarFile(file: {
  readonly type: string | null;
  readonly size: number;
}): string | null {
  const isAllowedType = AVATAR_MIME_TYPES.some((type) => type === file.type);
  const isAllowedSize =
    file.size > 0 && file.size <= ACCOUNT_LIMITS.avatarMaxBytes;
  return isAllowedType && isAllowedSize ? null : AVATAR_FILE_ERROR;
}
