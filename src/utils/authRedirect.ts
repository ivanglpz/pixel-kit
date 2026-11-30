import type { Route } from "next";
import type { OAuthProvider } from "./oauth";
import { buildHomeHref, type AuthEntry } from "./organizationRoutes";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9._~\-/]*)?(?:\?[^\\#\s]*)?$/;

const NEXT_PARAM = "next";

export function safeNext(value: unknown): Route | null {
  if (typeof value !== "string") return null;
  if (value.startsWith("//") || value.includes("\\")) return null;
  if (value.split("/").includes("..")) return null;
  return SAFE_NEXT_PATTERN.test(value) ? (value as Route) : null;
}

export function resolveAuthRedirect(next: unknown): Route {
  return safeNext(next) ?? buildHomeHref();
}

function withNext(path: string, next: Route | null): string {
  if (next === null) return path;
  return `${path}?${new URLSearchParams({ [NEXT_PARAM]: next }).toString()}`;
}

export function buildAuthEntryHref(
  entry: AuthEntry,
  next: Route | null,
): Route {
  return withNext(`/${entry}`, next) as Route;
}

export function buildOAuthStartHref(
  provider: OAuthProvider,
  next: Route | null,
): string {
  return withNext(`/api/auth/${provider}`, next);
}
