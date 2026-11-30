import {
  isOAuthProvider,
  OAUTH_PROVIDERS,
  type OAuthAccountMatch,
  type OAuthProvider,
} from "./oauth";
import { buildHomeHref } from "./organizationRoutes";

export const ACCOUNT_LINK_COOKIE = "accountLink";
export const ACCOUNT_LINK_MAX_AGE_SECONDS = 300;

const MIN_NONCE_LENGTH = 16;
const CONNECT_RETURN_PATTERN = /^(?:\/es)?\/app(?:[/?#][^\s\\]*)?$/;

export interface ConnectedAccount {
  readonly provider: OAuthProvider;
  readonly email: string | null;
}

export type OAuthIntent =
  | { readonly kind: "login" }
  | {
      readonly kind: "connect";
      readonly userId: string;
      readonly returnPath: string;
    };

export interface OAuthStatePayload {
  readonly nonce: string;
  readonly provider: OAuthProvider;
  readonly intent: OAuthIntent;
}

export type CallbackIntent =
  | { readonly kind: "login" }
  | {
      readonly kind: "connect";
      readonly userId: string;
      readonly returnPath: string;
    }
  | { readonly kind: "session-mismatch"; readonly returnPath: string };

export type ConnectRejection = "identity-taken" | "provider-connected";

export type OAuthConnectDecision =
  | { readonly kind: "link"; readonly userId: string }
  | { readonly kind: "already-connected"; readonly userId: string }
  | { readonly kind: "rejected"; readonly reason: ConnectRejection };

export type RemoveAccountDecision =
  | { readonly kind: "allowed" }
  | {
      readonly kind: "rejected";
      readonly reason: "not-connected" | "last-provider";
    };

export const ACCOUNT_LINK_ERRORS = [
  "state",
  "denied",
  "email",
  "identity-taken",
  "provider-connected",
  "session-mismatch",
  "failed",
] as const;

export type AccountLinkError = (typeof ACCOUNT_LINK_ERRORS)[number];

export type AccountLinkResult =
  | { readonly kind: "connected"; readonly provider: OAuthProvider }
  | {
      readonly kind: "failed";
      readonly provider: OAuthProvider;
      readonly reason: AccountLinkError;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function toAccountLinkError(value: unknown): AccountLinkError | null {
  return ACCOUNT_LINK_ERRORS.find((reason) => reason === value) ?? null;
}

function toConnectedAccount(value: unknown): ConnectedAccount | null {
  if (!isRecord(value) || !isOAuthProvider(value.provider)) return null;
  return { provider: value.provider, email: readNonEmptyString(value.email) };
}

export function toConnectedAccounts(
  value: unknown,
): readonly ConnectedAccount[] {
  if (!Array.isArray(value)) return [];
  const accounts = value.flatMap((entry) => {
    const account = toConnectedAccount(entry);
    return account === null ? [] : [account];
  });
  return OAUTH_PROVIDERS.flatMap((provider) => {
    const ofProvider = accounts.filter(
      (account) => account.provider === provider,
    );
    const chosen =
      ofProvider.find((account) => account.email !== null) ?? ofProvider[0];
    return chosen === undefined ? [] : [chosen];
  });
}

export interface ConnectionRow {
  readonly provider: OAuthProvider;
  readonly account: ConnectedAccount | null;
}

export function toConnectionRows(
  enabledProviders: readonly OAuthProvider[],
  connectedAccounts: readonly ConnectedAccount[],
): readonly ConnectionRow[] {
  return OAUTH_PROVIDERS.flatMap((provider) => {
    const account =
      connectedAccounts.find((connected) => connected.provider === provider) ??
      null;
    const isListed = account !== null || enabledProviders.includes(provider);
    return isListed ? [{ provider, account }] : [];
  });
}

function parseOAuthIntent(value: unknown): OAuthIntent | null {
  if (!isRecord(value)) return null;
  if (value.kind === "login") return { kind: "login" };
  if (value.kind !== "connect") return null;
  const userId = readNonEmptyString(value.userId);
  const returnPath = readNonEmptyString(value.returnPath);
  if (userId === null || returnPath === null) return null;
  return { kind: "connect", userId, returnPath };
}

export function parseOAuthStatePayload(
  value: unknown,
): OAuthStatePayload | null {
  if (!isRecord(value) || !isOAuthProvider(value.provider)) return null;
  const nonce = readNonEmptyString(value.nonce);
  if (nonce === null || nonce.length < MIN_NONCE_LENGTH) return null;
  const intent = parseOAuthIntent(value.intent);
  if (intent === null) return null;
  return { nonce, provider: value.provider, intent };
}

export function resolveCallbackIntent(
  intent: OAuthIntent,
  sessionUserId: string | null,
): CallbackIntent {
  switch (intent.kind) {
    case "login":
      return { kind: "login" };
    case "connect":
      return sessionUserId === intent.userId
        ? intent
        : { kind: "session-mismatch", returnPath: intent.returnPath };
  }
}

export function decideOAuthConnect(
  provider: OAuthProvider,
  sessionUser: OAuthAccountMatch,
  linkedUser: OAuthAccountMatch | null,
): OAuthConnectDecision {
  if (linkedUser !== null) {
    return linkedUser.userId === sessionUser.userId
      ? { kind: "already-connected", userId: sessionUser.userId }
      : { kind: "rejected", reason: "identity-taken" };
  }
  if (sessionUser.connectedProviders.includes(provider)) {
    return { kind: "rejected", reason: "provider-connected" };
  }
  return { kind: "link", userId: sessionUser.userId };
}

export function canRemoveOAuthAccount(
  connectedProviders: readonly OAuthProvider[],
  provider: OAuthProvider,
): RemoveAccountDecision {
  if (!connectedProviders.includes(provider)) {
    return { kind: "rejected", reason: "not-connected" };
  }
  const hasOtherProvider = connectedProviders.some(
    (connected) => connected !== provider,
  );
  return hasOtherProvider
    ? { kind: "allowed" }
    : { kind: "rejected", reason: "last-provider" };
}

export function toConnectReturnPath(value: unknown): string {
  if (typeof value !== "string") return buildHomeHref();
  return CONNECT_RETURN_PATTERN.test(value) ? value : buildHomeHref();
}

export function encodeAccountLinkResult(result: AccountLinkResult): string {
  switch (result.kind) {
    case "connected":
      return `connected.${result.provider}`;
    case "failed":
      return `failed.${result.provider}.${result.reason}`;
  }
}

export function parseAccountLinkResult(
  value: unknown,
): AccountLinkResult | null {
  if (typeof value !== "string") return null;
  const [kind, provider, reason, ...rest] = value.split(".");
  if (rest.length > 0 || !isOAuthProvider(provider)) return null;
  if (kind === "connected") {
    return reason === undefined ? { kind: "connected", provider } : null;
  }
  if (kind !== "failed") return null;
  const linkError = toAccountLinkError(reason);
  return linkError === null
    ? null
    : { kind: "failed", provider, reason: linkError };
}
