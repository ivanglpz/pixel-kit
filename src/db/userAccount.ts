import { UserSchema } from "@/db/schemas/users";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import jwt from "jsonwebtoken";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

export const DEFAULT_AVATAR_URL =
  "https://res.cloudinary.com/whil/image/upload/v1759465443/app/pixelkit/profile/i5aos6iqnm6eifuryrls.jpg";

const TOKEN_EXPIRES_IN = "24h";
const PASSWORD_SALT_ROUNDS = 10;
const AVATAR_SIZE_PX = 512;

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

function toOwnPhotoUrl(photoUrl: string | null | undefined): string | null {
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
  const result = await cloudinary.uploader.upload(filepath, {
    folder: `app/pixelkit/users/${userId}/photo`,
    public_id: "avatar",
    overwrite: true,
    invalidate: true,
    resource_type: "image",
    transformation: [
      {
        width: AVATAR_SIZE_PX,
        height: AVATAR_SIZE_PX,
        crop: "fill",
        gravity: "face",
      },
    ],
  });

  const photoUrl = `${result.secure_url}?v=${Date.now()}`;
  const user = await UserSchema.findByIdAndUpdate(
    userId,
    { $set: { photoUrl } },
    { new: true },
  );
  return user ? photoUrl : null;
}

export async function removeAvatar(userId: string): Promise<boolean> {
  try {
    await cloudinary.uploader.destroy(
      `app/pixelkit/users/${userId}/photo/avatar`,
      { invalidate: true },
    );
  } catch (error) {
    console.error("Cloudinary avatar delete failed:", error);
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
