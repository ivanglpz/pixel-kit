import { isEntityId } from "@/domain/ids";
import type {
  InvitationConflictReason,
  OrganizationInvitation,
  PendingInvitation,
} from "@/domain/invitations";
import {
  computeInvitationExpiry,
  isInvitationExpired,
  normalizeEmail,
} from "@/domain/invitations";
import type { AssignableRole } from "@/domain/organization-permissions";
import {
  ROLE_LABELS,
  normalizeInvitationRole,
  normalizeRole,
} from "@/domain/organization-permissions";
import type { OrganizationSummary } from "@/domain/organizations";
import type { Membership } from "./organizationMembers";
import { forgetNotifications, notifyUser } from "./notifications";
import { findMembership } from "./organizationMembers";
import { getDatabase } from "./ports/database";
import type { AuthorRecord, InvitationRecord } from "./ports/records";
import type { Repositories } from "./ports/repositories";

const FORMER_MEMBER_NAME = "A former member";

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

type UserNames = ReadonlyMap<string, AuthorRecord>;

function readName(names: UserNames, userId: string): string {
  const author = names.get(userId);
  return author === undefined ? FORMER_MEMBER_NAME : author.fullName;
}

function toOrganizationInvitation(
  invitation: InvitationRecord,
  names: UserNames,
): OrganizationInvitation {
  return {
    _id: invitation.id,
    email: invitation.email,
    role: normalizeInvitationRole(invitation.role),
    invitedByName: readName(names, invitation.invitedById),
    expiresAt: invitation.expiresAt.toISOString(),
  };
}

function isAnswerable(invitation: InvitationRecord, now: Date): boolean {
  return (
    invitation.status === "pending" &&
    !isInvitationExpired(invitation.expiresAt, now)
  );
}

async function readInvitationFor(
  tx: Repositories,
  userId: string,
  invitationId: string,
  now: Date,
): Promise<
  | { readonly kind: "answerable"; readonly invitation: InvitationRecord }
  | InvitationAnswerFailure
> {
  if (!isEntityId(invitationId)) return { kind: "not-found" };
  const invitation = await tx.invitations.findById(invitationId);
  if (invitation === null) return { kind: "not-found" };
  const user = await tx.users.findById(userId);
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

async function findInviteConflict(
  db: Repositories,
  organizationId: string,
  email: string,
  invitedUserId: string | null,
  now: Date,
): Promise<"already-member" | "already-invited" | null> {
  if (
    invitedUserId !== null &&
    (await findMembership(invitedUserId, organizationId)) !== null
  ) {
    return "already-member";
  }
  if (await db.invitations.hasPending(organizationId, email, now)) {
    return "already-invited";
  }
  return null;
}

function notifyInvited(
  userId: string,
  membership: Membership,
  role: AssignableRole,
  referenceId: string,
): Promise<void> {
  return notifyUser({
    userId,
    type: "organization_invite",
    message: `You have been invited to join the organization "${membership.organizationName}" as ${ROLE_LABELS[role]}.`,
    referenceId,
  });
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
  const db = await getDatabase();
  const { organizationId } = membership;
  const invitedUser = await db.users.findByEmail(email);
  const conflict = await findInviteConflict(
    db,
    organizationId,
    email,
    invitedUser === null ? null : invitedUser.id,
    now,
  );
  if (conflict !== null) return { kind: "conflict", reason: conflict };
  await db.invitations.cancelExpired(organizationId, email, now);
  const created = await db.invitations.create({
    organizationId,
    email,
    role,
    invitedById: membership.userId,
    createdAt: now,
    expiresAt: computeInvitationExpiry(now),
  });
  if (invitedUser !== null) {
    await notifyInvited(invitedUser.id, membership, role, created.id);
  }
  const names = await db.users.findPublicNames([created.invitedById]);
  return {
    kind: "created",
    invitation: toOrganizationInvitation(created, names),
  };
}

export async function listOrganizationInvitations(
  organizationId: string,
): Promise<readonly OrganizationInvitation[]> {
  const db = await getDatabase();
  const invitations =
    await db.invitations.listPendingByOrganization(organizationId);
  const names = await db.users.findPublicNames(
    invitations.map((invitation) => invitation.invitedById),
  );
  return invitations.map((invitation) =>
    toOrganizationInvitation(invitation, names),
  );
}

export async function listMyInvitations(
  userId: string,
  now: Date,
): Promise<readonly PendingInvitation[]> {
  const db = await getDatabase();
  const user = await db.users.findById(userId);
  if (user === null) return [];
  const invitations = await db.invitations.listPendingForEmail(
    normalizeEmail(user.email),
    now,
  );
  const [names, organizationNames] = await Promise.all([
    db.users.findPublicNames(
      invitations.map((invitation) => invitation.invitedById),
    ),
    db.organizations.findNames(
      invitations.map((invitation) => invitation.organizationId),
    ),
  ]);
  return invitations.flatMap((invitation) => {
    const organizationName = organizationNames.get(invitation.organizationId);
    if (organizationName === undefined) return [];
    return [
      {
        _id: invitation.id,
        organization: {
          _id: invitation.organizationId,
          name: organizationName,
        },
        role: normalizeInvitationRole(invitation.role),
        invitedByName: readName(names, invitation.invitedById),
        expiresAt: invitation.expiresAt.toISOString(),
      },
    ];
  });
}

export async function findInvitationOrganizationId(
  invitationId: string,
): Promise<string | null> {
  if (!isEntityId(invitationId)) return null;
  const db = await getDatabase();
  const invitation = await db.invitations.findById(invitationId);
  return invitation === null ? null : invitation.organizationId;
}

export async function acceptInvitation(
  userId: string,
  invitationId: string,
  now: Date,
): Promise<AcceptInvitationResult> {
  const db = await getDatabase();
  return db.transaction(async (tx): Promise<AcceptInvitationResult> => {
    const found = await readInvitationFor(tx, userId, invitationId, now);
    if (found.kind !== "answerable") return found;
    const { invitation } = found;
    const organization = await tx.organizations.findById(
      invitation.organizationId,
    );
    if (organization === null) return { kind: "invalid" };
    const existing = organization.members.find(
      (member) => member.userId === userId,
    );
    const role =
      existing === undefined
        ? normalizeInvitationRole(invitation.role)
        : normalizeRole(existing.role);
    const answered = await tx.invitations.answer(invitation.id, "accepted");
    if (!answered) return { kind: "invalid" };
    if (existing === undefined) {
      await tx.organizations.addMember(organization.id, { userId, role });
    }
    await tx.notifications.replaceForReference(userId, invitation.id, {
      type: "organization_joined",
      message: `You have joined the organization "${organization.name}" as ${ROLE_LABELS[role]}.`,
    });
    return {
      kind: "accepted",
      organization: {
        _id: organization.id,
        name: organization.name,
        role,
      },
    };
  });
}

export async function rejectInvitation(
  userId: string,
  invitationId: string,
  now: Date,
): Promise<RejectInvitationResult> {
  const db = await getDatabase();
  return db.transaction(async (tx): Promise<RejectInvitationResult> => {
    const found = await readInvitationFor(tx, userId, invitationId, now);
    if (found.kind !== "answerable") return found;
    const rejected = await tx.invitations.answer(
      found.invitation.id,
      "rejected",
    );
    return rejected ? { kind: "rejected" } : { kind: "invalid" };
  });
}

export async function cancelInvitation(
  invitationId: string,
): Promise<CancelInvitationResult> {
  const db = await getDatabase();
  const cancelled = await db.invitations.answer(invitationId, "cancelled");
  if (!cancelled) return { kind: "invalid" };
  await forgetNotifications(invitationId);
  return { kind: "cancelled" };
}
