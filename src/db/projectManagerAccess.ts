import { canManageProjects } from "@/domain/organization-permissions";
import { findMembership } from "./organizationMembers";

export async function canManageProjectsIn(
  userId: string,
  organizationId: unknown,
): Promise<boolean> {
  const membership = await findMembership(userId, organizationId);
  return membership !== null && canManageProjects(membership.role);
}
