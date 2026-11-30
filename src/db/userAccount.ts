import { getDatabase } from "@/db/ports/database";
import type { AccountRecord } from "@/db/ports/records";
import { getActiveStorageProvider } from "@/storage/registry";
import {
  canRemoveOAuthAccount,
  toConnectedAccounts,
  type ConnectedAccount,
} from "@/utils/accountLinking";
import {
  AVATAR_TRANSFORM,
  buildAvatarKey,
  withCacheBust,
} from "@/utils/assets";
import type { OAuthAccountMatch, OAuthProvider } from "@/utils/oauth";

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

export type UnlinkOAuthAccountResult =
  | { readonly kind: "removed"; readonly user: AccountProfile }
  | { readonly kind: "not-connected" }
  | { readonly kind: "last-provider" };

export function toOwnPhotoUrl(
  photoUrl: string | null | undefined,
): string | null {
  if (!photoUrl || photoUrl === DEFAULT_AVATAR_URL) return null;
  return photoUrl;
}

export function toAccountProfile(account: AccountRecord): AccountProfile {
  return {
    userId: account.id,
    email: account.email,
    fullName: account.fullName,
    photoUrl: toOwnPhotoUrl(account.photoUrl),
    connectedAccounts: toConnectedAccounts(account.oauthAccounts),
    createdAt: new Date(account.createdAt).toISOString(),
  };
}

export function toAccountMatch(
  account: AccountRecord | null,
): OAuthAccountMatch | null {
  if (account === null) return null;
  return {
    userId: account.id,
    connectedProviders: account.oauthAccounts.map((linked) => linked.provider),
  };
}

export async function findProfile(
  userId: string,
): Promise<AccountProfile | null> {
  const db = await getDatabase();
  const account = await db.users.findAccountById(userId);
  return account === null ? null : toAccountProfile(account);
}

export async function updateProfile(
  userId: string,
  fullName: string,
): Promise<AccountProfile | null> {
  const db = await getDatabase();
  const account = await db.users.updateProfile(userId, { fullName });
  return account === null ? null : toAccountProfile(account);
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
  const db = await getDatabase();
  const wasUpdated = await db.users.setPhotoUrl(userId, photoUrl);
  return wasUpdated ? photoUrl : null;
}

export async function removeAvatar(userId: string): Promise<boolean> {
  const removed = await getActiveStorageProvider().remove([
    buildAvatarKey(userId),
  ]);
  if (removed.kind === "failed") {
    console.error("Avatar delete failed:", removed.detail);
  }

  const db = await getDatabase();
  return db.users.setPhotoUrl(userId, null);
}

export async function unlinkOAuthAccount(
  userId: string,
  provider: OAuthProvider,
): Promise<UnlinkOAuthAccountResult | null> {
  const db = await getDatabase();
  const removed = await db.users.unlinkOAuthAccountUnlessLast(userId, provider);
  if (removed !== null) {
    return { kind: "removed", user: toAccountProfile(removed) };
  }

  const current = toAccountMatch(await db.users.findAccountById(userId));
  if (current === null) return null;
  const decision = canRemoveOAuthAccount(current.connectedProviders, provider);
  if (decision.kind === "rejected") return { kind: decision.reason };

  const retried = await db.users.unlinkOAuthAccountUnlessLast(userId, provider);
  return retried === null
    ? { kind: "last-provider" }
    : { kind: "removed", user: toAccountProfile(retried) };
}
