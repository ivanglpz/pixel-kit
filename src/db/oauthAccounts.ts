import { UserSchema } from "@/db/schemas/users";
import {
  toAccountProfile,
  type AccountProfile,
  type TokenUser,
} from "@/db/userAccount";
import {
  canRemoveOAuthAccount,
  type OAuthIntent,
} from "@/utils/accountLinking";
import {
  isOAuthProvider,
  type OAuthAccountMatch,
  type OAuthProvider,
} from "@/utils/oauth";
import { mongo } from "mongoose";

const DUPLICATE_KEY_CODE = 11000;

export interface StoredOAuthAccount {
  readonly provider: OAuthProvider;
  readonly providerUserId: string;
  readonly email: string;
}

export type LinkOAuthAccountResult =
  | { readonly kind: "linked"; readonly user: TokenUser }
  | { readonly kind: "provider-connected" }
  | { readonly kind: "identity-taken" }
  | { readonly kind: "not-found" };

export type UnlinkOAuthAccountResult =
  | { readonly kind: "removed"; readonly user: AccountProfile }
  | { readonly kind: "not-connected" }
  | { readonly kind: "last-provider" };

type ConnectTarget = Extract<OAuthIntent, { readonly kind: "connect" }>;

function readConnectedProviders(oauthAccounts: unknown): OAuthProvider[] {
  if (!Array.isArray(oauthAccounts)) return [];
  return oauthAccounts.flatMap((account: unknown) => {
    const provider =
      typeof account === "object" && account !== null && "provider" in account
        ? account.provider
        : null;
    return isOAuthProvider(provider) ? [provider] : [];
  });
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY_CODE
  );
}

export async function findAccountMatch(
  filter: object,
): Promise<OAuthAccountMatch | null> {
  const user = await UserSchema.findOne(filter, { _id: 1, oauthAccounts: 1 });
  if (!user) return null;
  return {
    userId: user._id.toString(),
    connectedProviders: readConnectedProviders(user.oauthAccounts),
  };
}

async function addOAuthAccount(
  userId: string,
  account: StoredOAuthAccount,
): Promise<LinkOAuthAccountResult> {
  try {
    const user = await UserSchema.findOneAndUpdate(
      { _id: userId, "oauthAccounts.provider": { $ne: account.provider } },
      {
        $push: {
          oauthAccounts: {
            provider: account.provider,
            providerUserId: account.providerUserId,
            email: account.email,
          },
        },
      },
      { new: true },
    );
    if (user) return { kind: "linked", user };
  } catch (error) {
    if (isDuplicateKeyError(error)) return { kind: "identity-taken" };
    throw error;
  }
  const exists = await UserSchema.exists({ _id: userId });
  return exists ? { kind: "provider-connected" } : { kind: "not-found" };
}

export function linkOAuthAccount(
  userId: string,
  account: StoredOAuthAccount,
): Promise<LinkOAuthAccountResult> {
  return addOAuthAccount(userId, account);
}

export function connectOAuthAccount(
  target: ConnectTarget,
  account: StoredOAuthAccount,
): Promise<LinkOAuthAccountResult> {
  return addOAuthAccount(target.userId, account);
}

export async function fillOAuthAccountEmail(
  userId: string,
  account: StoredOAuthAccount,
): Promise<void> {
  await UserSchema.updateOne(
    {
      _id: userId,
      oauthAccounts: {
        $elemMatch: {
          provider: account.provider,
          providerUserId: account.providerUserId,
          email: { $exists: false },
        },
      },
    },
    { $set: { "oauthAccounts.$.email": account.email } },
  );
}

async function pullOAuthAccount(
  userId: string,
  provider: OAuthProvider,
): Promise<AccountProfile | null> {
  const user = await UserSchema.findOneAndUpdate(
    {
      _id: userId,
      "oauthAccounts.provider": provider,
      oauthAccounts: { $elemMatch: { provider: { $ne: provider } } },
    },
    { $pull: { oauthAccounts: { provider } } },
    { new: true },
  );
  return user ? toAccountProfile(user) : null;
}

export async function unlinkOAuthAccount(
  userId: string,
  provider: OAuthProvider,
): Promise<UnlinkOAuthAccountResult | null> {
  const removed = await pullOAuthAccount(userId, provider);
  if (removed !== null) return { kind: "removed", user: removed };

  const current = await findAccountMatch({ _id: userId });
  if (current === null) return null;
  const decision = canRemoveOAuthAccount(current.connectedProviders, provider);
  if (decision.kind === "rejected") return { kind: decision.reason };

  const retried = await pullOAuthAccount(userId, provider);
  return retried === null
    ? { kind: "last-provider" }
    : { kind: "removed", user: retried };
}
