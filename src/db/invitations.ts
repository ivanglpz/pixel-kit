import mongoose, { isValidObjectId, Types } from "mongoose";
import type {
  InvitationConflictReason,
  OrganizationInvitation,
  PendingInvitation,
} from "@/utils/invitations";
import {
  computeInvitationExpiry,
  isInvitationExpired,
  normalizeEmail,
} from "@/utils/invitations";
import type { AssignableRole } from "@/utils/organizationPermissions";
import {
  ROLE_LABELS,
  normalizeInvitationRole,
  normalizeRole,
} from "@/utils/organizationPermissions";
import type { OrganizationSummary } from "@/utils/organizations";
import type { Membership, StoredOrganization } from "./organizationMembers";
import { forgetNotifications, notifyUser } from "./notifications";
import { findMembership } from "./organizationMembers";
import type { InvitationStatus } from "./schemas/invitations";
import { OrganizationInvitation as InvitationModel } from "./schemas/invitations";
import { UserNotification } from "./schemas/notifications";
import { Organization } from "./schemas/organizations";
import { UserSchema } from "./schemas/users";

const FORMER_MEMBER_NAME = "A former member";

interface StoredInvitation {
  readonly _id: Types.ObjectId;
  readonly organization: Types.ObjectId;
  readonly email: string;
  readonly role: string;
  readonly invitedBy: Types.ObjectId;
  readonly status: InvitationStatus;
  readonly expiresAt: Date;
}

interface StoredUserName {
  readonly _id: Types.ObjectId;
  readonly fullName: string;
}

interface StoredUserEmail {
  readonly _id: Types.ObjectId;
  readonly email: string;
}

interface StoredOrganizationName {
  readonly _id: Types.ObjectId;
  readonly name: string;
}

export type CreateInvitationResult =
  | { readonly kind: "created"; readonly invitation: OrganizationInvitation }
  | { readonly kind: "conflict"; readonly reason: InvitationConflictReason };

export type InvitationAnswerFailure =
  | { readonly kind: "not-found" }
  | { readonly kind: "forbidden" }
  | { readonly kind: "invalid" };

export type AcceptInvitationResult =
  | { readonly kind: "accepted"; readonly organization: OrganizationSummary }
  | InvitationAnswerFailure;

export type RejectInvitationResult =
  | { readonly kind: "rejected" }
  | InvitationAnswerFailure;

export type CancelInvitationResult =
  | { readonly kind: "cancelled" }
  | { readonly kind: "invalid" };

async function readUserNames(
  userIds: readonly Types.ObjectId[],
): Promise<ReadonlyMap<string, string>> {
  const users = await UserSchema.find({ _id: { $in: userIds } })
    .select("fullName")
    .lean<StoredUserName[]>();
  return new Map(users.map((user) => [user._id.toString(), user.fullName]));
}

function readName(names: ReadonlyMap<string, string>, userId: Types.ObjectId) {
  const name = names.get(userId.toString());
  return name === undefined ? FORMER_MEMBER_NAME : name;
}

function toOrganizationInvitation(
  invitation: StoredInvitation,
  names: ReadonlyMap<string, string>,
): OrganizationInvitation {
  return {
    _id: invitation._id.toString(),
    email: invitation.email,
    role: normalizeInvitationRole(invitation.role),
    invitedByName: readName(names, invitation.invitedBy),
    expiresAt: invitation.expiresAt.toISOString(),
  };
}

function isAnswerable(invitation: StoredInvitation, now: Date): boolean {
  return (
    invitation.status === "pending" &&
    !isInvitationExpired(invitation.expiresAt, now)
  );
}

async function readInvitationFor(
  userId: string,
  invitationId: string,
  now: Date,
  session: mongoose.ClientSession,
): Promise<
  | { readonly kind: "answerable"; readonly invitation: StoredInvitation }
  | InvitationAnswerFailure
> {
  if (!isValidObjectId(invitationId)) return { kind: "not-found" };
  const invitation = await InvitationModel.findById(invitationId)
    .session(session)
    .lean<StoredInvitation>();
  if (invitation === null) return { kind: "not-found" };
  const user = await UserSchema.findById(userId)
    .select("email")
    .session(session)
    .lean<StoredUserEmail>();
  if (
    user === null ||
    normalizeEmail(invitation.email) !== normalizeEmail(user.email)
  ) {
    return { kind: "forbidden" };
  }
  return isAnswerable(invitation, now)
    ? { kind: "answerable", invitation }
    : { kind: "invalid" };
}

export async function createInvitation({
  membership,
  email,
  role,
  now,
}: {
  readonly membership: Membership;
  readonly email: string;
  readonly role: AssignableRole;
  readonly now: Date;
}): Promise<CreateInvitationResult> {
  const organizationId = new Types.ObjectId(membership.organizationId);
  const invitedUser = await UserSchema.findOne({ email })
    .select("email")
    .lean<StoredUserEmail>();
  if (
    invitedUser !== null &&
    (await findMembership(
      invitedUser._id.toString(),
      membership.organizationId,
    )) !== null
  ) {
    return { kind: "conflict", reason: "already-member" };
  }
  const isInvited = await InvitationModel.exists({
    organization: organizationId,
    email,
    status: "pending",
    expiresAt: { $gt: now },
  });
  if (isInvited !== null) {
    return { kind: "conflict", reason: "already-invited" };
  }
  await InvitationModel.updateMany(
    {
      organization: organizationId,
      email,
      status: "pending",
      expiresAt: { $lte: now },
    },
    { $set: { status: "cancelled" } },
  );
  const created = await InvitationModel.create({
    organization: organizationId,
    email,
    role,
    invitedBy: new Types.ObjectId(membership.userId),
    status: "pending",
    createdAt: now,
    expiresAt: computeInvitationExpiry(now),
  });
  if (invitedUser !== null) {
    await notifyUser({
      user: invitedUser._id,
      type: "organization_invite",
      message: `You have been invited to join the organization "${membership.organizationName}" as ${ROLE_LABELS[role]}.`,
      referenceId: created._id,
    });
  }
  const names = await readUserNames([created.invitedBy]);
  return {
    kind: "created",
    invitation: toOrganizationInvitation(created.toObject(), names),
  };
}

export async function listOrganizationInvitations(
  organizationId: string,
): Promise<readonly OrganizationInvitation[]> {
  const invitations = await InvitationModel.find({
    organization: new Types.ObjectId(organizationId),
    status: "pending",
  })
    .sort({ createdAt: -1 })
    .lean<StoredInvitation[]>();
  const names = await readUserNames(
    invitations.map((invitation) => invitation.invitedBy),
  );
  return invitations.map((invitation) =>
    toOrganizationInvitation(invitation, names),
  );
}

export async function listMyInvitations(
  userId: string,
  now: Date,
): Promise<readonly PendingInvitation[]> {
  const user = await UserSchema.findById(userId)
    .select("email")
    .lean<StoredUserEmail>();
  if (user === null) return [];
  const invitations = await InvitationModel.find({
    email: normalizeEmail(user.email),
    status: "pending",
    expiresAt: { $gt: now },
  })
    .sort({ createdAt: -1 })
    .lean<StoredInvitation[]>();
  const [names, organizations] = await Promise.all([
    readUserNames(invitations.map((invitation) => invitation.invitedBy)),
    Organization.find({
      _id: { $in: invitations.map((invitation) => invitation.organization) },
    })
      .select("name")
      .lean<StoredOrganizationName[]>(),
  ]);
  const organizationNames = new Map(
    organizations.map((organization) => [
      organization._id.toString(),
      organization.name,
    ]),
  );
  return invitations.flatMap((invitation) => {
    const organizationId = invitation.organization.toString();
    const organizationName = organizationNames.get(organizationId);
    if (organizationName === undefined) return [];
    return [
      {
        _id: invitation._id.toString(),
        organization: { _id: organizationId, name: organizationName },
        role: normalizeInvitationRole(invitation.role),
        invitedByName: readName(names, invitation.invitedBy),
        expiresAt: invitation.expiresAt.toISOString(),
      },
    ];
  });
}

export async function findInvitationOrganizationId(
  invitationId: string,
): Promise<string | null> {
  if (!isValidObjectId(invitationId)) return null;
  const invitation = await InvitationModel.findById(invitationId)
    .select("organization")
    .lean<Pick<StoredInvitation, "organization">>();
  return invitation === null ? null : invitation.organization.toString();
}

export function acceptInvitation(
  userId: string,
  invitationId: string,
  now: Date,
): Promise<AcceptInvitationResult> {
  return mongoose.connection.transaction(
    async (session): Promise<AcceptInvitationResult> => {
      const found = await readInvitationFor(userId, invitationId, now, session);
      if (found.kind !== "answerable") return found;
      const { invitation } = found;
      const organization = await Organization.findById(invitation.organization)
        .select("name members")
        .session(session)
        .lean<StoredOrganization>();
      if (organization === null) return { kind: "invalid" };
      const existing = organization.members.find(
        (member) => member.user.toString() === userId,
      );
      const role =
        existing === undefined
          ? normalizeInvitationRole(invitation.role)
          : normalizeRole(existing.role);
      const answered = await InvitationModel.updateOne(
        { _id: invitation._id, status: "pending" },
        { $set: { status: "accepted" } },
        { session },
      );
      if (answered.modifiedCount === 0) return { kind: "invalid" };
      if (existing === undefined) {
        await Organization.updateOne(
          { _id: organization._id },
          { $push: { members: { user: new Types.ObjectId(userId), role } } },
          { session },
        );
      }
      await UserNotification.updateMany(
        { user: new Types.ObjectId(userId), referenceId: invitation._id },
        {
          $set: {
            type: "organization_joined",
            message: `You have joined the organization "${organization.name}" as ${ROLE_LABELS[role]}.`,
            read: false,
          },
        },
        { session },
      );
      return {
        kind: "accepted",
        organization: {
          _id: organization._id.toString(),
          name: organization.name,
          role,
        },
      };
    },
  );
}

export function rejectInvitation(
  userId: string,
  invitationId: string,
  now: Date,
): Promise<RejectInvitationResult> {
  return mongoose.connection.transaction(
    async (session): Promise<RejectInvitationResult> => {
      const found = await readInvitationFor(userId, invitationId, now, session);
      if (found.kind !== "answerable") return found;
      const result = await InvitationModel.updateOne(
        { _id: found.invitation._id, status: "pending" },
        { $set: { status: "rejected" } },
        { session },
      );
      return result.modifiedCount === 0
        ? { kind: "invalid" }
        : { kind: "rejected" };
    },
  );
}

export async function cancelInvitation(
  invitationId: string,
): Promise<CancelInvitationResult> {
  const invitationObjectId = new Types.ObjectId(invitationId);
  const result = await InvitationModel.updateOne(
    { _id: invitationObjectId, status: "pending" },
    { $set: { status: "cancelled" } },
  );
  if (result.modifiedCount === 0) return { kind: "invalid" };
  await forgetNotifications(invitationObjectId);
  return { kind: "cancelled" };
}
