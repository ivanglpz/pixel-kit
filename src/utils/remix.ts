import type { Route } from "next";
import { canManageProjects } from "./organizationPermissions";
import { GUEST_PATH } from "./organizationRoutes";
import type { OAuthErrorCode, OAuthProvider } from "./oauth";
import type { OrganizationSummary } from "./organizations";

export const AUTH_NEXT_PARAM = "next";
export const OAUTH_NEXT_COOKIE = "oauthNext";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9_-]+)*\/?$/;

export type SessionState = "signed-in" | "signed-out";

export function remixPath(projectId: string): Route {
  return `/app/remix/${encodeURIComponent(projectId)}` as Route;
}

function withQuery(
  path: string,
  params: Readonly<Record<string, string | null>>,
): string {
  const entries = Object.entries(params).flatMap(([key, value]) =>
    value === null ? [] : [[key, value]],
  );
  if (entries.length === 0) return path;
  return `${path}?${new URLSearchParams(entries).toString()}`;
}

export function withAuthNext(
  authPath: "/login" | "/signup",
  next: string | null,
): Route {
  return withQuery(authPath, { [AUTH_NEXT_PARAM]: next }) as Route;
}

export function oauthStartPath(
  provider: OAuthProvider,
  next: string | null,
): string {
  return withQuery(`/api/auth/${provider}`, { [AUTH_NEXT_PARAM]: next });
}

export function oauthErrorPath(
  code: OAuthErrorCode,
  next: string | null,
): string {
  return withQuery("/login", { oauthError: code, [AUTH_NEXT_PARAM]: next });
}

export function remixEntryHref(
  projectId: string,
  session: SessionState,
): Route {
  if (session === "signed-in") return remixPath(projectId);
  return withQuery(GUEST_PATH, { remix: projectId }) as Route;
}

export function readAuthNext(value: unknown): Route | null {
  const next = Array.isArray(value) ? value[0] : value;
  if (typeof next !== "string") return null;
  return SAFE_NEXT_PATTERN.test(next) ? (next as Route) : null;
}

export function pickRemixOrganization(
  organizations: readonly OrganizationSummary[],
  lastOrganizationId: string | null,
): OrganizationSummary | null {
  const editable = organizations.filter((organization) =>
    canManageProjects(organization.role),
  );
  const last = editable.find(
    (organization) => organization._id === lastOrganizationId,
  );
  return last ?? editable[0] ?? null;
}
