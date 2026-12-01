import type { Route } from "next";
import type { OAuthErrorCode, OAuthProvider } from "./oauth";

export const AUTH_NEXT_PARAM = "next";
export const OAUTH_NEXT_COOKIE = "oauthNext";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9_-]+)*\/?$/;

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
  return SAFE_NEXT_PATTERN.test(next) ? (next as Route) : null;
}
