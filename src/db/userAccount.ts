import { UserSchema } from "@/db/schemas/users";
import { getActiveStorageProvider } from "@/storage/registry";
import {
  AVATAR_TRANSFORM,
  buildAvatarKey,
  withCacheBust,
} from "@/utils/assets";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const DEFAULT_AVATAR_URL =
  "https://res.cloudinary.com/whil/image/upload/v1759465443/app/pixelkit/profile/i5aos6iqnm6eifuryrls.jpg";

const TOKEN_EXPIRES_IN = "24h";
const PASSWORD_SALT_ROUNDS = 10;

export interface AccountProfile {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
  readonly passwordUpdatedAt: string | null;
  readonly createdAt: string;
}

export type ChangePasswordResult =
  | { readonly kind: "changed"; readonly token: string }
  | { readonly kind: "wrong-password" }
  | { readonly kind: "not-found" };

interface TokenUser {
  readonly _id: { toString(): string };
  readonly email: string;
  readonly fullName: string;
}

interface StoredUser extends TokenUser {
  readonly photoUrl?: string | null;
  readonly passwordUpdatedAt?: Date | null;
  readonly createdAt: Date;
}

function toIso(date: Date | null | undefined): string | null {
  return date ? new Date(date).toISOString() : null;
}

export function toOwnPhotoUrl(
  photoUrl: string | null | undefined,
): string | null {
  if (!photoUrl || photoUrl === DEFAULT_AVATAR_URL) return null;
  return photoUrl;
}

function toAccountProfile(user: StoredUser): AccountProfile {
  return {
    userId: user._id.toString(),
    email: user.email,
    fullName: user.fullName,
    photoUrl: toOwnPhotoUrl(user.photoUrl),
    passwordUpdatedAt: toIso(user.passwordUpdatedAt),
    createdAt: new Date(user.createdAt).toISOString(),
  };
}

export function signToken(user: TokenUser): string {
  return jwt.sign(
    {
      email: user.email,
      fullName: user.fullName,
      userId: user._id.toString(),
    },
    process.env.JWT_SECRET!,
    { expiresIn: TOKEN_EXPIRES_IN },
  );
}

export async function findProfile(
  userId: string,
): Promise<AccountProfile | null> {
  const user = await UserSchema.findById(userId, { password: 0 });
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
    mimeType: null,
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

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const user = await UserSchema.findById(userId);
  if (!user) return { kind: "not-found" };

  const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
  if (!isCurrentValid) return { kind: "wrong-password" };

  user.password = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
  user.passwordUpdatedAt = new Date();
  await user.save();

  return { kind: "changed", token: signToken(user) };
}
