import type {
  PublicGalleryPage,
  PublicGalleryProject,
  PublicOrganizationGallery,
  PublicOrganizationProfile,
} from "@/domain/organization-visibility";
import { readPublicOrganizationProfile } from "@/domain/organization-visibility";
import type { PublicGalleryCursor } from "@/domain/public-gallery-cursor";
import { encodePublicGalleryCursor } from "@/domain/public-gallery-cursor";
import { projectSharePath } from "@/config/seo";
import { toProjectShareLink } from "@/domain/share-paths";
import { getDatabase } from "./ports/database";
import type { ProjectRecord } from "./ports/records";
import type { Database } from "./ports/repositories";

export const PUBLIC_GALLERY_PAGE_SIZE = 24;

const SITEMAP_ORGANIZATION_LIMIT = 1000;

interface PublicOrganizationEntry {
  readonly id: string;
  readonly profile: PublicOrganizationProfile;
}

function toGalleryProject(
  project: ProjectRecord,
  organizationSlug: string,
): PublicGalleryProject {
  return {
    id: project.id,
    path: projectSharePath(
      toProjectShareLink({
        projectId: project.id,
        projectSlug: project.slug,
        organizationSlug,
      }),
    ),
    name: project.name,
    previewUrl: project.previewUrl === null ? "" : project.previewUrl,
    prompt: project.prompt,
    updatedAt:
      project.updatedAt === null ? null : project.updatedAt.toISOString(),
  };
}

async function findPublicOrganization(
  db: Database,
  slug: string,
): Promise<PublicOrganizationEntry | null> {
  const organization = await db.organizations.findPublicBySlug(slug);
  if (organization === null) return null;
  const profile = readPublicOrganizationProfile(organization);
  return profile === null ? null : { id: organization.id, profile };
}

async function findPublicProjectsPage(
  db: Database,
  organization: PublicOrganizationEntry,
  cursor: PublicGalleryCursor | null,
): Promise<PublicGalleryPage> {
  const rows = await db.projects.listPublicByOrganization(organization.id, {
    limit: PUBLIC_GALLERY_PAGE_SIZE + 1,
    after: cursor,
  });
  const projects = rows
    .slice(0, PUBLIC_GALLERY_PAGE_SIZE)
    .map((project) => toGalleryProject(project, organization.profile.slug));
  const last = projects.at(-1);
  const hasMore = rows.length > PUBLIC_GALLERY_PAGE_SIZE;
  return {
    projects,
    nextCursor:
      hasMore && last !== undefined ? encodePublicGalleryCursor(last) : null,
  };
}

export async function findPublicOrganizationGallery(
  slug: string,
): Promise<PublicOrganizationGallery | null> {
  const db = await getDatabase();
  const organization = await findPublicOrganization(db, slug);
  if (organization === null) return null;
  const [page, projectCount] = await Promise.all([
    findPublicProjectsPage(db, organization, null),
    db.projects.countPublicByOrganization(organization.id),
  ]);
  return { ...organization.profile, ...page, projectCount };
}

export async function findPublicOrganizationProjects(
  slug: string,
  cursor: PublicGalleryCursor | null,
): Promise<PublicGalleryPage | null> {
  const db = await getDatabase();
  const organization = await findPublicOrganization(db, slug);
  if (organization === null) return null;
  return findPublicProjectsPage(db, organization, cursor);
}

export async function listPublicOrganizationSlugs(): Promise<
  readonly string[]
> {
  const db = await getDatabase();
  return db.organizations.listPublicSlugs(SITEMAP_ORGANIZATION_LIMIT);
}
