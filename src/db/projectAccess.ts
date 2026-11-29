import { isValidObjectId, type Types } from "mongoose";
import {
  canManageProjects,
  type OrganizationRole,
} from "@/utils/organizationPermissions";
import { findMembership } from "./organizationMembers";
import { Project } from "./schemas/projects";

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

interface StoredProjectOwner {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly organization: Types.ObjectId;
}

export async function authorizeProject(
  userId: string,
  projectId: string,
  permission: ProjectPermission,
): Promise<ProjectAccess> {
  if (!isValidObjectId(projectId)) return { kind: "not-found" };
  const project = await Project.findById(projectId)
    .select("name organization")
    .lean<StoredProjectOwner>();
  if (project === null) return { kind: "not-found" };
  const membership = await findMembership(
    userId,
    project.organization.toString(),
  );
  if (membership === null) return { kind: "not-found" };
  const canEdit = canManageProjects(membership.role);
  if (permission === "edit" && !canEdit) {
    return { kind: "forbidden", role: membership.role };
  }
  return new AllowedProjectAccess({
    userId,
    projectId: project._id.toString(),
    projectName: project.name,
    organizationId: membership.organizationId,
    role: membership.role,
    canEdit,
  });
}
