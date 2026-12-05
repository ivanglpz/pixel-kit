import { suggestOrganizationSlug } from "@/domain/organization-slug";
import { suggestShareSlug } from "@/domain/share-slug";
import type { OrganizationRecord, ProjectRecord } from "./ports/records";
import type { Database } from "./ports/repositories";

export async function withProjectSlug(
  source: Pick<Database, "projects">,
  project: ProjectRecord,
): Promise<ProjectRecord> {
  if (project.slug !== null) return project;
  const ensured = await source.projects.ensureSlug(
    project.id,
    suggestShareSlug("project", project.name),
  );
  return ensured === null ? project : ensured;
}

export async function withOrganizationSlug(
  source: Pick<Database, "organizations">,
  organization: OrganizationRecord,
): Promise<OrganizationRecord> {
  if (organization.slug !== null) return organization;
  const ensured = await source.organizations.ensureSlug(
    organization.id,
    suggestOrganizationSlug(organization.name),
  );
  return ensured === null ? organization : ensured;
}

export function withProjectSlugs(
  source: Pick<Database, "projects">,
  projects: readonly ProjectRecord[],
): Promise<readonly ProjectRecord[]> {
  return projects.reduce<Promise<readonly ProjectRecord[]>>(
    async (pending, project) => [
      ...(await pending),
      await withProjectSlug(source, project),
    ],
    Promise.resolve([]),
  );
}

export function withOrganizationSlugs(
  source: Pick<Database, "organizations">,
  organizations: readonly OrganizationRecord[],
): Promise<readonly OrganizationRecord[]> {
  return organizations.reduce<Promise<readonly OrganizationRecord[]>>(
    async (pending, organization) => [
      ...(await pending),
      await withOrganizationSlug(source, organization),
    ],
    Promise.resolve([]),
  );
}
