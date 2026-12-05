import { isEntityId } from "@/domain/ids";
import type { GalleryLookup, ProjectShareLookup } from "@/domain/share-route";
import { withOrganizationSlug, withProjectSlug } from "./lazySlugs";
import { getDatabase } from "./ports/database";
import type { OrganizationRecord, ProjectRecord } from "./ports/records";
import type { Database } from "./ports/repositories";

async function findOrganizationBySlug(
  db: Database,
  slug: string,
): Promise<OrganizationRecord | null> {
  const claim = await db.slugs.resolve({
    kind: "organization",
    scope: "",
    slug,
  });
  if (claim !== null) return db.organizations.findById(claim.targetId);
  return db.organizations.findBySlug(slug);
}

async function findProjectBySlug(
  db: Database,
  organizationId: string,
  slug: string,
): Promise<ProjectRecord | null> {
  const claim = await db.slugs.resolve({
    kind: "project",
    scope: organizationId,
    slug,
  });
  if (claim !== null) return db.projects.findById(claim.targetId);
  return db.projects.findBySlug(organizationId, slug);
}

function toLookup(
  project: ProjectRecord,
  organization: OrganizationRecord | null,
): ProjectShareLookup {
  return {
    projectId: project.id,
    isPublic: project.isPublic,
    organizationSlug: organization === null ? null : organization.slug,
    projectSlug: project.slug,
  };
}

export async function readOrganizationSlug(
  source: Pick<Database, "organizations">,
  organizationId: string,
): Promise<string | null> {
  const found = await source.organizations.findById(organizationId);
  if (found === null) return null;
  return (await withOrganizationSlug(source, found)).slug;
}

async function findProjectInOrganization(
  db: Database,
  organization: OrganizationRecord,
  projectSlug: string,
): Promise<ProjectRecord | null> {
  return isEntityId(projectSlug)
    ? db.projects.findById(projectSlug)
    : findProjectBySlug(db, organization.id, projectSlug);
}

export async function findProjectShareLookup(
  organizationSlug: string,
  projectSlug: string,
): Promise<ProjectShareLookup | null> {
  const db = await getDatabase();
  const organization = await findOrganizationBySlug(db, organizationSlug);
  if (organization === null) return null;
  const project = await findProjectInOrganization(
    db,
    organization,
    projectSlug,
  );
  if (project === null || project.organizationId !== organization.id) {
    return null;
  }
  return toLookup(await withProjectSlug(db, project), organization);
}

export async function findLegacyShareLookup(
  projectId: string,
): Promise<ProjectShareLookup | null> {
  if (!isEntityId(projectId)) return null;
  const db = await getDatabase();
  const project = await db.projects.findById(projectId);
  if (project === null) return null;
  const found = await db.organizations.findById(project.organizationId);
  return toLookup(
    await withProjectSlug(db, project),
    found === null ? null : await withOrganizationSlug(db, found),
  );
}

export async function findGalleryLookup(
  slug: string,
): Promise<GalleryLookup | null> {
  const db = await getDatabase();
  const organization = await findOrganizationBySlug(db, slug);
  if (organization === null || organization.slug === null) return null;
  return { isPublic: organization.isPublic, slug: organization.slug };
}
