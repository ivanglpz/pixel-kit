import { withProjectSlugs } from "./lazySlugs";
import { getDatabase } from "./ports/database";
import { toProjectResponse } from "./projectResponse";
import { readOrganizationSlug } from "./shareLinks";

export async function listOrganizationProjects(organizationId: string) {
  const db = await getDatabase();
  const organizationSlug = await readOrganizationSlug(db, organizationId);
  const projects = await db.projects.listByOrganization(organizationId, {
    nameContains: null,
    limit: null,
    offset: 0,
  });
  const withSlugs = await withProjectSlugs(db, projects);
  return withSlugs.map((project) =>
    toProjectResponse(project, organizationSlug),
  );
}
