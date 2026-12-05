import { organizationGalleryPath } from "@/config/seo";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import {
  PUBLIC_MISSING_PAGE_CACHE_CONTROL,
  PUBLIC_PAGE_CACHE_CONTROL,
} from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import {
  resolveGalleryRoute,
  type GalleryLookup,
  type GalleryRequest,
} from "@/domain/share-route";
import type { PublicPagePlan } from "./publicPageResponse";
import { findGalleryLookup } from "./shareLinks";
import { findPublicOrganizationGallery } from "./publicOrganizations";

export interface PublicGalleryProps {
  readonly gallery: PublicOrganizationGallery | null;
  readonly path: string;
  readonly now: string;
}

async function readGallery(slug: string): Promise<{
  readonly gallery: PublicOrganizationGallery | null;
  readonly failed: boolean;
}> {
  try {
    return {
      gallery: await findPublicOrganizationGallery(slug),
      failed: false,
    };
  } catch (error) {
    reportError("Public gallery lookup failed:", error);
    return { gallery: null, failed: true };
  }
}

type GalleryPagePlan = PublicPagePlan<PublicGalleryProps>;

function pageProps(
  gallery: PublicOrganizationGallery | null,
  slug: string,
): PublicGalleryProps {
  return {
    gallery,
    path: organizationGalleryPath(slug),
    now: new Date().toISOString(),
  };
}

async function readLookup(slug: string): Promise<GalleryLookup | "failed"> {
  try {
    return (await findGalleryLookup(slug)) ?? { isPublic: false, slug };
  } catch (error) {
    reportError("Public gallery route lookup failed:", error);
    return "failed";
  }
}

async function renderPlan(slug: string): Promise<GalleryPagePlan> {
  const { gallery, failed } = await readGallery(slug);
  const props = pageProps(gallery, slug);
  if (failed) return { kind: "page", props, status: 503, cacheControl: null };
  return gallery === null
    ? {
        kind: "page",
        props,
        status: 404,
        cacheControl: PUBLIC_MISSING_PAGE_CACHE_CONTROL,
      }
    : {
        kind: "page",
        props,
        status: null,
        cacheControl: PUBLIC_PAGE_CACHE_CONTROL,
      };
}

export async function planPublicGalleryPage(
  request: GalleryRequest,
): Promise<GalleryPagePlan> {
  const lookup = await readLookup(request.slug);
  if (lookup === "failed") return renderPlan(request.slug);
  const decision = resolveGalleryRoute(request, lookup);
  return decision.kind === "redirect"
    ? { kind: "redirect", destination: decision.destination }
    : renderPlan(request.slug);
}
