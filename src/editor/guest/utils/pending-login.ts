import {
  isOAuthProvider,
  OAUTH_STATE_MAX_AGE_SECONDS,
  type OAuthProvider,
} from "@/domain/oauth";

export const PENDING_LOGIN_KEY = "pixel-kit:guest-pending-login";

const PENDING_LOGIN_MAX_AGE_MS = OAUTH_STATE_MAX_AGE_SECONDS * 1_000;

export interface PendingLogin {
  readonly provider: OAuthProvider;
  readonly startedAt: number;
}

export function encodePendingLogin(pending: PendingLogin): string {
  return JSON.stringify(pending);
}

function parsePendingLogin(raw: string): PendingLogin | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const provider = "provider" in value ? value.provider : null;
    const startedAt = "startedAt" in value ? value.startedAt : null;
    if (!isOAuthProvider(provider) || typeof startedAt !== "number") {
      return null;
    }
    return { provider, startedAt };
  } catch {
    return null;
  }
}

export function readAbandonedLogin(
  raw: string | null,
  now: number,
): OAuthProvider | null {
  if (raw === null) return null;
  const pending = parsePendingLogin(raw);
  if (pending === null) return null;
  const age = now - pending.startedAt;
  if (age < 0 || age > PENDING_LOGIN_MAX_AGE_MS) return null;
  return pending.provider;
}
