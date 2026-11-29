import { isValidObjectId, type Types } from "mongoose";
import {
  canWriteAssets,
  type AssetAccess,
  type AssetScope,
} from "@/utils/assets";
import { Organization } from "./schemas/organizations";
import { Project } from "./schemas/projects";

interface OrganizationMembers {
  readonly _id: Types.ObjectId;
  readonly members: readonly {
    readonly user: Types.ObjectId;
    readonly role: string;
  }[];
}

interface StoredProject {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly organization: Types.ObjectId;
}

export interface AssetProject {
  readonly projectId: string;
  readonly organizationId: string;
  readonly name: string;
}

export type ProjectAssetAccess =
  | { readonly kind: "not-found" }
  | {
      readonly kind: "found";
      readonly project: AssetProject;
      readonly access: AssetAccess;
    };

function toAccess(
  organization: OrganizationMembers | undefined,
  userId: string,
): AssetAccess {
  if (organization === undefined) return { kind: "not-found" };
  const member = organization.members.find(
    (candidate) => candidate.user.toString() === userId,
  );
  return member === undefined
    ? { kind: "not-member" }
    : { kind: "member", canWrite: canWriteAssets(member.role) };
}

export async function findAssetAccessByOrganization(
  userId: string,
  organizationIds: readonly string[],
): Promise<Readonly<Record<string, AssetAccess>>> {
  const ids = [...new Set(organizationIds)].filter((id) => isValidObjectId(id));
  const organizations = await Organization.find({ _id: { $in: ids } })
    .select("members")
    .lean<OrganizationMembers[]>();
  return Object.fromEntries(
    ids.map((id) => [
      id,
      toAccess(
        organizations.find(
          (organization) => organization._id.toString() === id,
        ),
        userId,
      ),
    ]),
  );
}

export async function findAssetAccess(
  userId: string,
  organizationId: string,
): Promise<AssetAccess> {
  const accessById = await findAssetAccessByOrganization(userId, [
    organizationId,
  ]);
  return Object.hasOwn(accessById, organizationId)
    ? accessById[organizationId]
    : { kind: "not-found" };
}

export async function findProjectAssetAccess(
  userId: string,
  projectId: string,
): Promise<ProjectAssetAccess> {
  if (!isValidObjectId(projectId)) return { kind: "not-found" };
  const project = await Project.findById(projectId)
    .select("name organization")
    .lean<StoredProject>();
  if (project === null) return { kind: "not-found" };
  const organizationId = project.organization.toString();
  return {
    kind: "found",
    project: {
      projectId: project._id.toString(),
      organizationId,
      name: project.name,
    },
    access: await findAssetAccess(userId, organizationId),
  };
}

export interface ResolvedAssetScope {
  readonly organizationId: string;
  readonly projectId: string | null;
}

export type ScopeAssetAccess =
  | { readonly kind: "not-found" }
  | { readonly kind: "not-member" }
  | {
      readonly kind: "member";
      readonly canWrite: boolean;
      readonly scope: ResolvedAssetScope;
    };

function withScope(
  access: AssetAccess,
  scope: ResolvedAssetScope,
): ScopeAssetAccess {
  return access.kind === "member"
    ? { kind: "member", canWrite: access.canWrite, scope }
    : access;
}

export async function findScopeAssetAccess(
  userId: string,
  scope: AssetScope,
): Promise<ScopeAssetAccess> {
  if (scope.kind === "organization") {
    return withScope(await findAssetAccess(userId, scope.organizationId), {
      organizationId: scope.organizationId,
      projectId: scope.projectId,
    });
  }
  const found = await findProjectAssetAccess(userId, scope.projectId);
  if (found.kind === "not-found") return found;
  return withScope(found.access, {
    organizationId: found.project.organizationId,
    projectId: found.project.projectId,
  });
}
