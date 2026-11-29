import type { Types } from "mongoose";
import type {
  PublicGalleryPage,
  PublicGalleryProject,
  PublicOrganizationGallery,
  PublicOrganizationProfile,
} from "@/utils/organizationVisibility";
import { readPublicOrganizationProfile } from "@/utils/organizationVisibility";
import type { PublicGalleryCursor } from "@/utils/publicGalleryCursor";
import { encodePublicGalleryCursor } from "@/utils/publicGalleryCursor";
import { DB_CONNECT } from "./mongodb";
import { Organization } from "./schemas/organizations";
import { Project } from "./schemas/projects";

export const PUBLIC_GALLERY_PAGE_SIZE = 24;

const SITEMAP_ORGANIZATION_LIMIT = 1000;

const PUBLIC_PROFILE_FIELDS = {
  name: 1,
  slug: 1,
  description: 1,
  websiteUrl: 1,
};

const PUBLIC_PROJECT_FIELDS = { name: 1, previewUrl: 1, updatedAt: 1 };

interface PublicOrganizationRow {
  readonly _id: Types.ObjectId;
  readonly name?: unknown;
  readonly slug?: unknown;
  readonly description?: unknown;
  readonly websiteUrl?: unknown;
}

interface PublicGalleryProjectRow {
  readonly _id: unknown;
  readonly name?: unknown;
  readonly previewUrl?: unknown;
  readonly updatedAt?: unknown;
}

interface PublicOrganizationRecord {
  readonly id: Types.ObjectId;
  readonly profile: PublicOrganizationProfile;
}

function readUpdatedAt(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  return typeof value === "string" ? value : null;
}

function toGalleryProject(row: PublicGalleryProjectRow): PublicGalleryProject {
  return {
    id: String(row._id),
    name: typeof row.name === "string" ? row.name : "",
    previewUrl: typeof row.previewUrl === "string" ? row.previewUrl : "",
    updatedAt: readUpdatedAt(row.updatedAt),
  };
}

function afterCursor(cursor: PublicGalleryCursor | null) {
  if (cursor === null) return {};
  return {
    $or: [
      { updatedAt: { $lt: cursor.updatedAt } },
      { updatedAt: cursor.updatedAt, _id: { $lt: cursor.id } },
    ],
  };
}

async function findPublicOrganization(
  slug: string,
): Promise<PublicOrganizationRecord | null> {
  await DB_CONNECT();
  const organization = await Organization.findOne({ slug, isPublic: true })
    .select(PUBLIC_PROFILE_FIELDS)
    .lean<PublicOrganizationRow>();
  if (organization === null) return null;
  const profile = readPublicOrganizationProfile(organization);
  return profile === null ? null : { id: organization._id, profile };
}

async function findPublicProjectsPage(
  organizationId: Types.ObjectId,
  cursor: PublicGalleryCursor | null,
): Promise<PublicGalleryPage> {
  const rows = await Project.find({
    organization: organizationId,
    isPublic: true,
    ...afterCursor(cursor),
  })
    .select(PUBLIC_PROJECT_FIELDS)
    .sort({ updatedAt: -1, _id: -1 })
    .limit(PUBLIC_GALLERY_PAGE_SIZE + 1)
    .lean<PublicGalleryProjectRow[]>();
  const projects = rows
    .slice(0, PUBLIC_GALLERY_PAGE_SIZE)
    .map(toGalleryProject);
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
  const organization = await findPublicOrganization(slug);
  if (organization === null) return null;
  const [page, projectCount] = await Promise.all([
    findPublicProjectsPage(organization.id, null),
    Project.countDocuments({ organization: organization.id, isPublic: true }),
  ]);
  return { ...organization.profile, ...page, projectCount };
}

export async function findPublicOrganizationProjects(
  slug: string,
  cursor: PublicGalleryCursor | null,
): Promise<PublicGalleryPage | null> {
  const organization = await findPublicOrganization(slug);
  if (organization === null) return null;
  return findPublicProjectsPage(organization.id, cursor);
}

export async function listPublicOrganizationSlugs(): Promise<
  readonly string[]
> {
  await DB_CONNECT();
  const organizations = await Organization.find({
    isPublic: true,
    slug: { $type: "string" },
  })
    .select({ slug: 1, _id: 0 })
    .sort({ slug: 1 })
    .limit(SITEMAP_ORGANIZATION_LIMIT)
    .lean<{ readonly slug?: unknown }[]>();
  return organizations.flatMap((organization) =>
    typeof organization.slug === "string" ? [organization.slug] : [],
  );
}
