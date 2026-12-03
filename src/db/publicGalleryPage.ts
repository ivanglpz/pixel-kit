import { organizationGalleryPath } from "@/config/seo";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import {
  PUBLIC_MISSING_PAGE_CACHE_CONTROL,
  PUBLIC_PAGE_CACHE_CONTROL,
} from "@/utils/cache-control";
import { reportError } from "@/utils/report-error";
import type { PublicPagePlan } from "./publicPageResponse";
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

export async function planPublicGalleryPage(
  slug: string,
): Promise<PublicPagePlan<PublicGalleryProps>> {
  const { gallery, failed } = await readGallery(slug);
  const props = {
    gallery,
    path: organizationGalleryPath(slug),
    now: new Date().toISOString(),
  };
  if (failed) return { props, status: 503, cacheControl: null };
  return gallery === null
    ? { props, status: 404, cacheControl: PUBLIC_MISSING_PAGE_CACHE_CONTROL }
    : { props, status: null, cacheControl: PUBLIC_PAGE_CACHE_CONTROL };
}
