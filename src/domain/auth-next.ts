import type { Route } from "next";
import type { AuthEventName, OAuthErrorCode, OAuthProvider } from "./oauth";

export const AUTH_NEXT_PARAM = "next";
export const OAUTH_NEXT_COOKIE = "oauthNext";
export const APP_HOME_PATH = "/app";
export const WELCOME_PATH = "/app/welcome";
export const CONNECT_PATH = "/app/connect";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9_-]+)*\/?$/;
const CONSENT_PREFIX = "/oauth/authorize?";
const CONSENT_QUERY_MAX = 4096;
const CONSENT_NEXT_PATTERN =
  /^\/oauth\/authorize\?[A-Za-z0-9_.~%=&+-]{1,4096}$/;

export type SessionState = "signed-in" | "signed-out";

export function withQuery(
  path: string,
  params: Readonly<Record<string, string | null>>,
): string {
  const entries = Object.entries(params).flatMap(([key, value]) =>
    value === null ? [] : [[key, value]],
  );
  if (entries.length === 0) return path;
  return `${path}?${new URLSearchParams(entries).toString()}`;
}

export function withAuthNext(authPath: "/login", next: string | null): Route {
  return withQuery(authPath, { [AUTH_NEXT_PARAM]: next }) as Route;
}

export function oauthStartPath(
  provider: OAuthProvider,
  next: string | null,
): string {
  return withQuery(`/api/auth/${provider}`, { [AUTH_NEXT_PARAM]: next });
}

export const OAUTH_ERROR_PARAM = "oauthError";
export const OAUTH_PROVIDER_PARAM = "oauthProvider";

export function oauthErrorPath(
  code: OAuthErrorCode,
  provider: OAuthProvider,
  next: string | null,
): string {
  return withQuery("/login", {
    [OAUTH_ERROR_PARAM]: code,
    [OAUTH_PROVIDER_PARAM]: provider,
    [AUTH_NEXT_PARAM]: next,
  });
}

export function readAuthNext(value: unknown): Route | null {
  const next = Array.isArray(value) ? value[0] : value;
  if (typeof next !== "string") return null;
  const isSafe =
    SAFE_NEXT_PATTERN.test(next) || CONSENT_NEXT_PATTERN.test(next);
  return isSafe ? (next as Route) : null;
}

export function readConsentNext(resolvedUrl: string): Route | null {
  if (!resolvedUrl.startsWith(CONSENT_PREFIX)) return readAuthNext(resolvedUrl);
  const query = resolvedUrl.slice(CONSENT_PREFIX.length);
  if (query.length > CONSENT_QUERY_MAX) return null;
  const params = new URLSearchParams(query).toString();
  return readAuthNext(`${CONSENT_PREFIX}${params}`);
}

export function resolvePostLoginPath(
  event: AuthEventName,
  next: Route | null,
): Route {
  if (next !== null) return next;
  return event === "signed_up" ? CONNECT_PATH : APP_HOME_PATH;
}
