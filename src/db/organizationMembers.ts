import { isValidObjectId, Types } from "mongoose";
import type { OrganizationMember } from "@/utils/members";
import type {
  AssignableRole,
  MemberRef,
} from "@/utils/organizationPermissions";
import { normalizeRole } from "@/utils/organizationPermissions";
import { notifyUser } from "./notifications";
import { Organization } from "./schemas/organizations";
import { UserSchema } from "./schemas/users";

interface StoredMember {
  readonly user: Types.ObjectId;
  readonly role: string;
}

export interface StoredOrganization {
  readonly _id: Types.ObjectId;
  readonly name: string;
  readonly members: readonly StoredMember[];
}

interface StoredUser {
  readonly _id: Types.ObjectId;
  readonly fullName: string;
  readonly email: string;
  readonly photoUrl: string | null | undefined;
}

export interface Membership extends MemberRef {
  readonly organizationId: string;
  readonly organizationName: string;
}

function toMembership(
  organization: StoredOrganization,
  userId: string,
): Membership | null {
  const member = organization.members.find(
    (candidate) => candidate.user.toString() === userId,
  );
  return member === undefined
    ? null
    : {
        organizationId: organization._id.toString(),
        organizationName: organization.name,
        userId,
        role: normalizeRole(member.role),
      };
}

export async function findMembership(
  userId: string,
  organizationId: unknown,
): Promise<Membership | null> {
  if (!isValidObjectId(userId) || !isValidObjectId(organizationId)) {
    return null;
  }
  const organization = await Organization.findById(organizationId)
    .select("name members")
    .lean<StoredOrganization>();
  return organization === null ? null : toMembership(organization, userId);
}

function toOrganizationMember(
  member: StoredMember,
  users: ReadonlyMap<string, StoredUser>,
): OrganizationMember | null {
  const user = users.get(member.user.toString());
  if (user === undefined) return null;
  return {
    userId: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    photoUrl:
      typeof user.photoUrl === "string" && user.photoUrl !== ""
        ? user.photoUrl
        : null,
    role: normalizeRole(member.role),
  };
}

export async function listMembers(
  organizationId: string,
): Promise<readonly OrganizationMember[]> {
  const organization = await Organization.findById(organizationId)
    .select("name members")
    .lean<StoredOrganization>();
  if (organization === null) return [];
  const users = await UserSchema.find({
    _id: { $in: organization.members.map((member) => member.user) },
  })
    .select("fullName email photoUrl")
    .lean<StoredUser[]>();
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));
  return organization.members.flatMap((member) => {
    const listed = toOrganizationMember(member, usersById);
    return listed === null ? [] : [listed];
  });
}

export async function updateMemberRole(
  organizationId: string,
  memberId: string,
  role: AssignableRole,
): Promise<boolean> {
  const result = await Organization.updateOne(
    {
      _id: new Types.ObjectId(organizationId),
      "members.user": new Types.ObjectId(memberId),
    },
    { $set: { "members.$.role": role } },
  );
  return result.matchedCount > 0;
}

export async function removeMember(
  membership: Membership,
  memberId: string,
): Promise<boolean> {
  const result = await Organization.updateOne(
    { _id: new Types.ObjectId(membership.organizationId) },
    { $pull: { members: { user: new Types.ObjectId(memberId) } } },
  );
  if (result.modifiedCount === 0) return false;
  await notifyUser({
    user: new Types.ObjectId(memberId),
    type: "organization_removed",
    message: `You have been removed from the organization "${membership.organizationName}".`,
    referenceId: new Types.ObjectId(membership.organizationId),
  });
  return true;
}
