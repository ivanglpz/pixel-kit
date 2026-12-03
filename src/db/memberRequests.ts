import { validateInvitation } from "@/domain/invitations";
import {
  canManageMembers,
  decideRoleChange,
} from "@/domain/organization-permissions";
import { createInvitation } from "./invitations";
import { findMembership, updateMemberRole } from "./organizationMembers";

export interface MemberReply {
  readonly status: number;
  readonly body:
    | { readonly data: unknown }
    | { readonly error: string; readonly reason?: string };
}

function fail(status: number, error: string, reason?: string): MemberReply {
  return {
    status,
    body: reason === undefined ? { error } : { error, reason },
  };
}

export async function changeMemberRole(
  userId: string,
  input: {
    readonly organizationId: unknown;
    readonly memberId: string;
    readonly role: unknown;
  },
): Promise<MemberReply> {
  const actor = await findMembership(userId, input.organizationId);
  if (actor === null) {
    return fail(403, "Not allowed to manage members", "not-manager");
  }
  const target = await findMembership(input.memberId, actor.organizationId);
  if (target === null) return fail(404, "Member not found");

  const decision = decideRoleChange(actor, target, input.role);
  if (decision.kind === "denied") {
    return fail(
      decision.reason === "role-not-allowed" ? 400 : 403,
      "Role change not allowed",
      decision.reason,
    );
  }
  const isUpdated = await updateMemberRole(
    actor.organizationId,
    target.userId,
    decision.role,
  );
  return isUpdated
    ? {
        status: 200,
        body: { data: { memberId: target.userId, role: decision.role } },
      }
    : fail(404, "Member not found");
}

export async function inviteMember(
  userId: string,
  input: {
    readonly organizationId: unknown;
    readonly email: unknown;
    readonly role: unknown;
  },
): Promise<MemberReply> {
  const membership = await findMembership(userId, input.organizationId);
  if (membership === null || !canManageMembers(membership.role)) {
    return fail(403, "Not allowed to invite members", "not-manager");
  }
  const validation = validateInvitation(input);
  if (validation.kind === "invalid") {
    return fail(400, "Invalid invitation", validation.reason);
  }
  const result = await createInvitation({
    membership,
    email: validation.email,
    role: validation.role,
    now: new Date(),
  });
  return result.kind === "conflict"
    ? fail(409, "Invitation not created", result.reason)
    : { status: 201, body: { data: result.invitation } };
}
