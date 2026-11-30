import { UserSchema } from "@/db/schemas/users";
import { getActiveStorageProvider } from "@/storage/registry";
import {
  AVATAR_TRANSFORM,
  buildAvatarKey,
  withCacheBust,
} from "@/utils/assets";
import {
  toConnectedAccounts,
  type ConnectedAccount,
} from "@/utils/accountLinking";

export const DEFAULT_AVATAR_URL =
  "https://res.cloudinary.com/whil/image/upload/v1759465443/app/pixelkit/profile/i5aos6iqnm6eifuryrls.jpg";

export interface AccountProfile {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly connectedAccounts: readonly ConnectedAccount[];
  readonly createdAt: string;
}

export interface TokenUser {
  readonly _id: { toString(): string };
  readonly email: string;
  readonly fullName: string;
}

interface StoredUser extends TokenUser {
  readonly photoUrl?: string | null;
  readonly oauthAccounts: unknown;
  readonly createdAt: Date;
}

export function toOwnPhotoUrl(
  photoUrl: string | null | undefined,
): string | null {
  if (!photoUrl || photoUrl === DEFAULT_AVATAR_URL) return null;
  return photoUrl;
}

export function toAccountProfile(user: StoredUser): AccountProfile {
  return {
    userId: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    photoUrl: toOwnPhotoUrl(user.photoUrl),
    connectedAccounts: toConnectedAccounts(user.oauthAccounts),
    createdAt: new Date(user.createdAt).toISOString(),
  };
}

export async function findProfile(
  userId: string,
): Promise<AccountProfile | null> {
  const user = await UserSchema.findById(userId);
  return user ? toAccountProfile(user) : null;
}

export async function updateProfile(
  userId: string,
  fullName: string,
): Promise<AccountProfile | null> {
  const user = await UserSchema.findByIdAndUpdate(
    userId,
    { $set: { fullName } },
    { new: true },
  );
  return user ? toAccountProfile(user) : null;
}

export async function setAvatar(
  userId: string,
  filepath: string,
): Promise<string | null> {
  const provider = getActiveStorageProvider();
  const stored = await provider.upload({
    filePath: filepath,
    key: buildAvatarKey(userId),
    overwrite: true,
  });
  if (stored.kind === "failed") {
    throw new Error(`The avatar couldn't be uploaded: ${stored.detail}`);
  }

  const photoUrl = withCacheBust(
    provider.publicUrl(stored.value.key, AVATAR_TRANSFORM),
    Date.now(),
  );
  const user = await UserSchema.findByIdAndUpdate(
    userId,
    { $set: { photoUrl } },
    { new: true },
  );
  return user ? photoUrl : null;
}

export async function removeAvatar(userId: string): Promise<boolean> {
  const removed = await getActiveStorageProvider().remove([
    buildAvatarKey(userId),
  ]);
  if (removed.kind === "failed") {
    console.error("Avatar delete failed:", removed.detail);
  }

  const user = await UserSchema.findByIdAndUpdate(
    userId,
    { $set: { photoUrl: null } },
    { new: true },
  );
  return user !== null;
}
