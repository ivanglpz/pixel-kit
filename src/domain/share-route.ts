import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import {
  organizationSharePath,
  projectSharePathOf,
  toProjectShareLink,
} from "./share-paths";

export type ShareRouteDecision =
  | { readonly kind: "render" }
  | { readonly kind: "redirect"; readonly destination: string }
  | { readonly kind: "not-found" };

export type ShareQuery = Readonly<
  Record<string, string | readonly string[] | undefined>
>;

interface ShareRequestBase {
  readonly locale: Locale;
  readonly query: ShareQuery;
}

export interface ProjectShareRequest extends ShareRequestBase {
  readonly organizationSlug: string;
  readonly projectSlug: string;
}

export interface LegacyProjectRequest extends ShareRequestBase {
  readonly projectId: string;
}

export interface GalleryRequest extends ShareRequestBase {
  readonly slug: string;
}

export interface ProjectShareLookup {
  readonly projectId: string;
  readonly isPublic: boolean;
  readonly organizationSlug: string | null;
  readonly projectSlug: string | null;
}

export interface GalleryLookup {
  readonly isPublic: boolean;
  readonly slug: string;
}

const NOT_FOUND: ShareRouteDecision = { kind: "not-found" };

const RENDER: ShareRouteDecision = { kind: "render" };

function localePrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "" : `/${locale}`;
}

function toSearch(query: ShareQuery): string {
  const params = new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) =>
      value === undefined
        ? []
        : (typeof value === "string" ? [value] : value).map(
            (item): [string, string] => [key, item],
          ),
    ),
  );
  const search = params.toString();
  return search === "" ? "" : `?${search}`;
}

function redirectTo(
  path: string,
  request: ShareRequestBase,
): ShareRouteDecision {
  return {
    kind: "redirect",
    destination: `${localePrefix(request.locale)}${path}${toSearch(request.query)}`,
  };
}

export function resolveProjectShareRoute(
  request: ProjectShareRequest,
  lookup: ProjectShareLookup | null,
): ShareRouteDecision {
  if (lookup === null || !lookup.isPublic) return NOT_FOUND;
  const canonical = projectSharePathOf(toProjectShareLink(lookup));
  const requested = projectSharePathOf({
    kind: "slug",
    organizationSlug: request.organizationSlug,
    projectSlug: request.projectSlug,
  });
  return canonical === requested ? RENDER : redirectTo(canonical, request);
}

export function resolveLegacyProjectRoute(
  request: LegacyProjectRequest,
  lookup: ProjectShareLookup | null,
): ShareRouteDecision {
  if (lookup === null || !lookup.isPublic) return NOT_FOUND;
  const link = toProjectShareLink(lookup);
  return link.kind === "id"
    ? RENDER
    : redirectTo(projectSharePathOf(link), request);
}

export function resolveGalleryRoute(
  request: GalleryRequest,
  lookup: GalleryLookup | null,
): ShareRouteDecision {
  if (lookup === null || !lookup.isPublic) return NOT_FOUND;
  return lookup.slug === request.slug
    ? RENDER
    : redirectTo(organizationSharePath(lookup.slug), request);
}
