import {
  toOrganizationResponse,
  type OrganizationResponse,
} from "./organizations";
import { getDatabase } from "./ports/database";

export async function deleteOrganizationWithProjects(
  organizationId: string,
): Promise<OrganizationResponse | null> {
  const db = await getDatabase();
  const organization = await db.organizations.findById(organizationId);
  if (organization === null) return null;

  const projectIds = await db.projects.listIdsByOrganization(organization.id);
  const deleted = await db.transaction(async (tx) => {
    await tx.documents.deleteForProjects(projectIds);
    await tx.projects.deleteByOrganization(organization.id);
    await tx.variables.deleteForOrganization(organization.id);
    return tx.organizations.delete(organization.id);
  });
  return deleted === null ? null : toOrganizationResponse(deleted);
}
