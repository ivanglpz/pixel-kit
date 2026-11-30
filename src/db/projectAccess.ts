import { isEntityId } from "@/domain/ids";
import {
  canManageProjects,
  type OrganizationRole,
} from "@/domain/organization-permissions";
import { findMembership } from "./organizationMembers";
import { getDatabase } from "./ports/database";
import type { ProjectRecord } from "./ports/records";

export type ProjectPermission = "view" | "edit";

interface GrantedProjectAccess {
  readonly userId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly organizationId: string;
  readonly role: OrganizationRole;
  readonly canEdit: boolean;
}

class AllowedProjectAccess implements GrantedProjectAccess {
  readonly #brand = "allowed-project-access";
  readonly kind = "allowed";
  readonly userId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly organizationId: string;
  readonly role: OrganizationRole;
  readonly canEdit: boolean;

  constructor(granted: GrantedProjectAccess) {
    this.userId = granted.userId;
    this.projectId = granted.projectId;
    this.projectName = granted.projectName;
    this.organizationId = granted.organizationId;
    this.role = granted.role;
    this.canEdit = granted.canEdit;
  }
}

export type { AllowedProjectAccess };

export type ProjectAccess =
  | AllowedProjectAccess
  | { readonly kind: "not-found" }
  | { readonly kind: "forbidden"; readonly role: OrganizationRole };

async function findProject(projectId: string): Promise<ProjectRecord | null> {
  if (!isEntityId(projectId)) return null;
  const db = await getDatabase();
  return db.projects.findById(projectId);
}

export async function findProjectOrganizationId(
  projectId: string,
): Promise<string | null> {
  const project = await findProject(projectId);
  return project === null ? null : project.organizationId;
}

export async function authorizeProject(
  userId: string,
  projectId: string,
  permission: ProjectPermission,
): Promise<ProjectAccess> {
  const project = await findProject(projectId);
  if (project === null) return { kind: "not-found" };
  const membership = await findMembership(userId, project.organizationId);
  if (membership === null) return { kind: "not-found" };
  const canEdit = canManageProjects(membership.role);
  if (permission === "edit" && !canEdit) {
    return { kind: "forbidden", role: membership.role };
  }
  return new AllowedProjectAccess({
    userId,
    projectId: project.id,
    projectName: project.name,
    organizationId: membership.organizationId,
    role: membership.role,
    canEdit,
  });
}
