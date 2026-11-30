export const ORGANIZATION_ROLES = [
  "owner",
  "admin",
  "editor",
  "viewer",
] as const;

export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const ASSIGNABLE_ROLES = ["admin", "editor", "viewer"] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const LEGACY_ROLES = [
  "member",
  "developer",
  "designer",
  "commenter",
] as const;

export type LegacyRole = (typeof LEGACY_ROLES)[number];

export type StoredOrganizationRole = OrganizationRole | LegacyRole;

export const LEGACY_ROLE_REPLACEMENTS: Readonly<
  Record<LegacyRole, OrganizationRole>
> = {
  member: "editor",
  developer: "viewer",
  designer: "viewer",
  commenter: "viewer",
};

export const ROLE_LABELS: Readonly<Record<OrganizationRole, string>> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

const PROJECT_MANAGER_ROLES: readonly OrganizationRole[] = [
  "owner",
  "admin",
  "editor",
];

const MEMBER_MANAGER_ROLES: readonly OrganizationRole[] = ["owner", "admin"];

const AGENT_PROJECT_DELETER_ROLES: readonly OrganizationRole[] = [
  "owner",
  "admin",
];

const LOCKED_ROLES: readonly OrganizationRole[] = ["owner"];

const LEAST_PRIVILEGED_ROLE: AssignableRole = "viewer";

export interface MemberRef {
  readonly userId: string;
  readonly role: OrganizationRole;
}

export type RoleDeniedReason =
  | "not-manager"
  | "owner-locked"
  | "self"
  | "role-not-allowed";

export type RoleDecision =
  | { readonly kind: "allowed" }
  | { readonly kind: "denied"; readonly reason: RoleDeniedReason };

export type RoleChangeDecision =
  | { readonly kind: "allowed"; readonly role: AssignableRole }
  | { readonly kind: "denied"; readonly reason: RoleDeniedReason };

export function readOrganizationRole(value: unknown): OrganizationRole | null {
  const match = ORGANIZATION_ROLES.find((role) => role === value);
  return match === undefined ? null : match;
}

export function readAssignableRole(value: unknown): AssignableRole | null {
  const match = ASSIGNABLE_ROLES.find((role) => role === value);
  return match === undefined ? null : match;
}

function readLegacyRole(value: unknown): LegacyRole | null {
  const match = LEGACY_ROLES.find((role) => role === value);
  return match === undefined ? null : match;
}

export function normalizeRole(value: unknown): OrganizationRole {
  const role = readOrganizationRole(value);
  if (role !== null) return role;
  const legacyRole = readLegacyRole(value);
  return legacyRole === null
    ? LEAST_PRIVILEGED_ROLE
    : LEGACY_ROLE_REPLACEMENTS[legacyRole];
}

export function normalizeInvitationRole(value: unknown): AssignableRole {
  const role = readAssignableRole(normalizeRole(value));
  return role === null ? LEAST_PRIVILEGED_ROLE : role;
}

export function canManageProjects(role: OrganizationRole | null): boolean {
  return role !== null && PROJECT_MANAGER_ROLES.includes(role);
}

export function canManageMembers(role: OrganizationRole | null): boolean {
  return role !== null && MEMBER_MANAGER_ROLES.includes(role);
}

export function canManageOrganizationSettings(
  role: OrganizationRole | null,
): boolean {
  return role !== null && MEMBER_MANAGER_ROLES.includes(role);
}

export function canDeleteProjectsByAgent(
  role: OrganizationRole | null,
): boolean {
  return role !== null && AGENT_PROJECT_DELETER_ROLES.includes(role);
}

export function canDeleteOrganization(role: OrganizationRole | null): boolean {
  return role !== null && LOCKED_ROLES.includes(role);
}

export function decideMemberRemoval(
  actor: MemberRef,
  target: MemberRef,
): RoleDecision {
  if (!canManageMembers(actor.role)) {
    return { kind: "denied", reason: "not-manager" };
  }
  if (actor.userId === target.userId) {
    return { kind: "denied", reason: "self" };
  }
  if (LOCKED_ROLES.includes(target.role)) {
    return { kind: "denied", reason: "owner-locked" };
  }
  return { kind: "allowed" };
}

export function decideRoleChange(
  actor: MemberRef,
  target: MemberRef,
  nextRole: unknown,
): RoleChangeDecision {
  const decision = decideMemberRemoval(actor, target);
  if (decision.kind === "denied") return decision;
  const role = readAssignableRole(nextRole);
  return role === null
    ? { kind: "denied", reason: "role-not-allowed" }
    : { kind: "allowed", role };
}
