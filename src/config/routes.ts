import {
  APP_HOME_PATH,
  CONNECT_PATH,
  withAuthNext,
  withQuery,
  type SessionState,
} from "@/domain/auth-next";
import {
  GUEST_ENTRY_PARAM,
  guestEntryParam,
  type GuestEntry,
} from "@/domain/guest-entry";
import { isEntityId } from "@/domain/ids";
import type { RemixGoal } from "@/domain/remix";
import type { OrganizationSummary } from "@/domain/organizations";
import type { Route } from "next";
import { toProjectShareLink, type ProjectShareIds } from "@/domain/share-paths";
import type { Locale } from "@/i18n/config";
import {
  localizedPath,
  organizationGalleryPath,
  projectSharePath,
} from "./seo";

export function readOrganizationIdParam(
  param: string | readonly string[] | undefined,
): string | null {
  return isEntityId(param) ? param : null;
}

export function resolveHomeOrganization(
  organizations: readonly OrganizationSummary[],
  lastOrganizationId: string | null,
): OrganizationSummary | null {
  const last = organizations.find(
    (organization) => organization._id === lastOrganizationId,
  );
  return last ?? organizations[0] ?? null;
}

export function buildHomeHref(): Route {
  return APP_HOME_PATH;
}

export function buildConnectHref(): Route {
  return CONNECT_PATH;
}

export function mcpCtaHref(session: SessionState): Route {
  if (session === "signed-in") return buildConnectHref();
  return withAuthNext("/login", buildConnectHref());
}

export function buildOrganizationHref(organizationId: string): Route {
  return `/app/${organizationId}` as Route;
}

export function buildProjectsHref(lastOrganizationId: string | null): Route {
  return lastOrganizationId === null
    ? buildHomeHref()
    : buildOrganizationHref(lastOrganizationId);
}

export function buildNewProjectHref(organizationId: string): Route {
  return `/app/${organizationId}/projects/new` as Route;
}

export function buildMembersHref(organizationId: string): Route {
  return `/app/${organizationId}/settings/members` as Route;
}

export function buildOrganizationAssetsPath(organizationId: string): Route {
  return `/app/${organizationId}/assets` as Route;
}

export function buildOrganizationSettingsHref(organizationId: string): Route {
  return `/app/${organizationId}/settings/general` as Route;
}

export function buildPublicGalleryHref(slug: string): Route {
  return organizationGalleryPath(slug) as Route;
}

export const GUEST_PATH = "/guest";

export const GUEST_IMPORT_PATH = "/app/guest-import";

export function buildGuestHref(): Route {
  return GUEST_PATH;
}

const GUEST_PROJECT_PARAM = "project";

export function buildGuestProjectHref(
  projectId: string,
  entry: GuestEntry,
): Route {
  return withQuery(GUEST_PATH, {
    [GUEST_PROJECT_PARAM]: projectId,
    [GUEST_ENTRY_PARAM]: guestEntryParam(entry),
  }) as Route;
}

const GUEST_KEEP_PARAM = "keep";

const GUEST_KEEP_VALUE = "1";

export function buildGuestKeepHref(): Route {
  return `${GUEST_PATH}?${GUEST_KEEP_PARAM}=${GUEST_KEEP_VALUE}` as Route;
}

export function isGuestKeepRequest(search: URLSearchParams): boolean {
  return search.get(GUEST_KEEP_PARAM) === GUEST_KEEP_VALUE;
}

export function buildGuestImportHref(): Route {
  return GUEST_IMPORT_PATH;
}

export function buildProjectHref(projectId: string): Route {
  return `/app/project/${projectId}` as Route;
}

export function buildProjectShareUrl(
  origin: string,
  target: ProjectShareIds,
  isPublic: boolean,
): string {
  return isPublic
    ? `${origin}${projectSharePath(toProjectShareLink(target))}`
    : `${origin}/app/project/${target.projectId}`;
}

const CONNECT_RETURN_PATTERN = /^(?:\/es)?\/app(?:[/?#][^\s\\]*)?$/;

export function toConnectReturnPath(value: unknown): string {
  if (typeof value !== "string") return buildHomeHref();
  return CONNECT_RETURN_PATTERN.test(value) ? value : buildHomeHref();
}

export function remixPath(projectId: string, goal: RemixGoal = "edit"): Route {
  const base = `/app/remix/${encodeURIComponent(projectId)}`;
  return (goal === "connect" ? `${base}/connect` : base) as Route;
}

export function remixEntryHref(
  projectId: string,
  session: SessionState,
  goal: RemixGoal = "edit",
): Route {
  if (session === "signed-in") return remixPath(projectId, goal);
  if (goal === "connect") {
    return withAuthNext("/login", remixPath(projectId, goal));
  }
  return withQuery(GUEST_PATH, { remix: projectId }) as Route;
}

const CONNECT_PROJECT_PARAM = "project";

export function buildConnectProjectHref(projectId: string): Route {
  return withQuery(CONNECT_PATH, {
    [CONNECT_PROJECT_PARAM]: projectId,
  }) as Route;
}

export function readConnectProjectId(
  query: Readonly<Record<string, string | readonly string[] | undefined>>,
): string | null {
  const value = query[CONNECT_PROJECT_PARAM];
  return typeof value === "string" && isEntityId(value) ? value : null;
}

export function galleryRemixHref(projectId: string): Route {
  return withQuery(GUEST_PATH, {
    remix: projectId,
    [GUEST_ENTRY_PARAM]: guestEntryParam("gallery"),
  }) as Route;
}

export const EMBED_PATH_PREFIX = "/embed";

export function isEmbedPath(pathname: string): boolean {
  return [EMBED_PATH_PREFIX, `/es${EMBED_PATH_PREFIX}`].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function buildEmbedUrl(
  origin: string,
  token: string,
  locale: Locale,
): string {
  return `${origin}${localizedPath(`${EMBED_PATH_PREFIX}/${token}`, locale)}`;
}
