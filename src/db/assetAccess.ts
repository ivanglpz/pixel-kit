import {
  canWriteAssets,
  type AssetAccess,
  type AssetScope,
} from "@/domain/assets";
import { isEntityId } from "@/domain/ids";
import { getDatabase } from "./ports/database";
import type { OrganizationRecord } from "./ports/records";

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
  organization: OrganizationRecord | undefined,
  userId: string,
): AssetAccess {
  if (organization === undefined) return { kind: "not-found" };
  const member = organization.members.find(
    (candidate) => candidate.userId === userId,
  );
  return member === undefined
    ? { kind: "not-member" }
    : { kind: "member", canWrite: canWriteAssets(member.role) };
}

export async function findAssetAccessByOrganization(
  userId: string,
  organizationIds: readonly string[],
): Promise<Readonly<Record<string, AssetAccess>>> {
  const ids = [...new Set(organizationIds)].filter((id) => isEntityId(id));
  const db = await getDatabase();
  const organizations = await db.organizations.listByIds(ids);
  return Object.fromEntries(
    ids.map((id) => [
      id,
      toAccess(
        organizations.find((organization) => organization.id === id),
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
  const access = Object.hasOwn(accessById, organizationId)
    ? accessById[organizationId]
    : undefined;
  return access === undefined ? { kind: "not-found" } : access;
}

export async function findProjectAssetAccess(
  userId: string,
  projectId: string,
): Promise<ProjectAssetAccess> {
  if (!isEntityId(projectId)) return { kind: "not-found" };
  const db = await getDatabase();
  const project = await db.projects.findById(projectId);
  if (project === null) return { kind: "not-found" };
  return {
    kind: "found",
    project: {
      projectId: project.id,
      organizationId: project.organizationId,
      name: project.name,
    },
    access: await findAssetAccess(userId, project.organizationId),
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
