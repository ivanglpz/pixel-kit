import type { Route } from "next";
import { canManageProjects } from "./organizationPermissions";
import type { OrganizationSummary } from "./organizations";

export const AUTH_NEXT_PARAM = "next";

const SAFE_NEXT_PATTERN = /^\/app(?:\/[A-Za-z0-9_-]+)*\/?$/;

export type SessionState = "signed-in" | "signed-out";

export function remixPath(projectId: string): Route {
  return `/app/remix/${encodeURIComponent(projectId)}` as Route;
}

export function withAuthNext(
  authPath: "/login" | "/signup",
  next: string | null,
): Route {
  if (next === null) return authPath;
  const query = new URLSearchParams({ [AUTH_NEXT_PARAM]: next });
  return `${authPath}?${query.toString()}` as Route;
}

export function remixEntryHref(
  projectId: string,
  session: SessionState,
): Route {
  const target = remixPath(projectId);
  return session === "signed-in" ? target : withAuthNext("/signup", target);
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
