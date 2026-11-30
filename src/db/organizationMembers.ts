import { isEntityId } from "@/domain/ids";
import type { OrganizationMember } from "@/domain/members";
import type {
  AssignableRole,
  MemberRef,
} from "@/domain/organization-permissions";
import { normalizeRole } from "@/domain/organization-permissions";
import { notifyUser } from "./notifications";
import { getDatabase } from "./ports/database";
import type { MemberWithUserRecord, OrganizationRecord } from "./ports/records";

export interface Membership extends MemberRef {
  readonly organizationId: string;
  readonly organizationName: string;
}

function toMembership(
  organization: OrganizationRecord,
  userId: string,
): Membership | null {
  const member = organization.members.find(
    (candidate) => candidate.userId === userId,
  );
  return member === undefined
    ? null
    : {
        organizationId: organization.id,
        organizationName: organization.name,
        userId,
        role: normalizeRole(member.role),
      };
}

export async function findMembership(
  userId: string,
  organizationId: unknown,
): Promise<Membership | null> {
  if (!isEntityId(userId) || !isEntityId(organizationId)) {
    return null;
  }
  const db = await getDatabase();
  const organization = await db.organizations.findById(organizationId);
  return organization === null ? null : toMembership(organization, userId);
}

function toOrganizationMember(
  member: MemberWithUserRecord,
): OrganizationMember {
  return {
    userId: member.userId,
    fullName: member.fullName,
    email: member.email,
    photoUrl:
      member.photoUrl !== null && member.photoUrl !== ""
        ? member.photoUrl
        : null,
    role: normalizeRole(member.role),
  };
}

export async function listMembers(
  organizationId: string,
): Promise<readonly OrganizationMember[]> {
  const db = await getDatabase();
  const members = await db.organizations.listMembers(organizationId);
  return members.map(toOrganizationMember);
}

export async function updateMemberRole(
  organizationId: string,
  memberId: string,
  role: AssignableRole,
): Promise<boolean> {
  const db = await getDatabase();
  return db.organizations.updateMemberRole(organizationId, memberId, role);
}

export async function removeMember(
  membership: Membership,
  memberId: string,
): Promise<boolean> {
  const db = await getDatabase();
  const removed = await db.organizations.removeMember(
    membership.organizationId,
    memberId,
  );
  if (!removed) return false;
  await notifyUser({
    userId: memberId,
    type: "organization_removed",
    message: `You have been removed from the organization "${membership.organizationName}".`,
    referenceId: membership.organizationId,
  });
  return true;
}
