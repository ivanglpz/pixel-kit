export const ACCOUNT_LIMITS = {
  fullNameMax: 60,
  passwordMin: 8,
  passwordMax: 128,
  avatarMaxBytes: 5 * 1024 * 1024,
} as const;

export const AVATAR_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export type PasswordScore = 0 | 1 | 2 | 3 | 4;

const SCORE_BY_POINTS = [
  1, 1, 2, 3, 4,
] as const satisfies readonly PasswordScore[];

export const AVATAR_FILE_ERROR = "Use a PNG, JPEG, WebP or GIF up to 5 MB.";

export const FULL_NAME_ERROR = `Enter a name between 1 and ${ACCOUNT_LIMITS.fullNameMax} characters`;

export const PASSWORD_RULES_ERROR = `At least ${ACCOUNT_LIMITS.passwordMin} characters, a letter and a number.`;

export function validateFullName(value: string): string | null {
  const length = value.trim().length;
  if (length < 1 || length > ACCOUNT_LIMITS.fullNameMax) {
    return FULL_NAME_ERROR;
  }
  return null;
}

export function validateNewPassword(value: string): string | null {
  const isValid =
    value.length >= ACCOUNT_LIMITS.passwordMin &&
    value.length <= ACCOUNT_LIMITS.passwordMax &&
    /[A-Za-z]/.test(value) &&
    /[0-9]/.test(value);
  return isValid ? null : PASSWORD_RULES_ERROR;
}

export function scorePassword(value: string): PasswordScore {
  if (value === "") return 0;
  const points = [
    value.length >= ACCOUNT_LIMITS.passwordMin,
    value.length >= 12,
    /[a-z]/.test(value) && /[A-Z]/.test(value),
    /[^A-Za-z0-9]/.test(value) && /[0-9]/.test(value),
  ].filter(Boolean).length;
  return SCORE_BY_POINTS[points];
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
