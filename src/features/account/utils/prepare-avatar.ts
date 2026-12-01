import { ACCOUNT_LIMITS, AVATAR_MIME_TYPES } from "@/domain/account";
import { optimizeImageFile } from "@/utils/opt-img";

export const prepareAvatarFile = (file: File): Promise<File> =>
  optimizeImageFile({
    file,
    maxSide: ACCOUNT_LIMITS.avatarMaxSidePx,
    maxBytes: ACCOUNT_LIMITS.avatarMaxBytes,
    acceptedTypes: AVATAR_MIME_TYPES,
  }).catch(() => file);
