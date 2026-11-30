import type { OrganizationSummary } from "./organizations";
import type { Route } from "next";
import { buildAssetListUrl, type AssetListFilters } from "./assetList";
import { organizationGalleryPath, projectSharePath } from "./seo";

const ORGANIZATION_ID_PATTERN = /^[0-9a-f]{24}$/i;

export function isOrganizationId(value: unknown): value is string {
  return typeof value === "string" && ORGANIZATION_ID_PATTERN.test(value);
}

export function readOrganizationIdParam(
  param: string | string[] | undefined,
): string | null {
  return isOrganizationId(param) ? param : null;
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
  return "/app";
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

export function buildOrganizationSettingsHref(organizationId: string): Route {
  return `/app/${organizationId}/settings/general` as Route;
}

export function buildPublicGalleryHref(slug: string): Route {
  return organizationGalleryPath(slug) as Route;
}

export function buildPublicProjectHref(projectId: string): Route {
  return projectSharePath(projectId) as Route;
}

export function buildOrganizationAssetsHref(
  organizationId: string,
  filters: AssetListFilters | null,
  assetId: string | null,
): Route {
  const search = new URLSearchParams({
    ...(filters === null ? {} : buildAssetListUrl(filters)),
    ...(assetId === null ? {} : { asset: assetId }),
  }).toString();
  const path = `/app/${organizationId}/assets`;
  return (search === "" ? path : `${path}?${search}`) as Route;
}

export const GUEST_PATH = "/guest";

export const GUEST_IMPORT_PATH = "/app/guest-import";

export function buildGuestHref(): Route {
  return GUEST_PATH;
}

const GUEST_PROJECT_PARAM = "project";

export function buildGuestProjectHref(projectId: string): Route {
  return `${GUEST_PATH}?${GUEST_PROJECT_PARAM}=${encodeURIComponent(projectId)}` as Route;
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
