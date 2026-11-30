import { isRecord } from "@/editor/document";
import type {
  InvitationConflictReason,
  OrganizationInvitation,
  PendingInvitation,
} from "@/domain/invitations";
import type { AssignableRole } from "@/domain/organization-permissions";
import { readAssignableRole } from "@/domain/organization-permissions";
import type { OrganizationSummary } from "@/domain/organizations";
import { isAxiosError } from "axios";
import { api } from "@/services/axios";
import { toOrganizationSummary } from "@/features/organizations";

const READ_TIMEOUT_MS = 30_000;
const INVITATION_WRITE_TIMEOUT_MS = 15 * 1000;
const BAD_REQUEST_STATUS = 400;
const CONFLICT_STATUS = 409;

export type InviteRejectionReason = "invalid-email" | InvitationConflictReason;

const INVITE_REJECTION_REASONS: readonly InviteRejectionReason[] = [
  "invalid-email",
  "already-member",
  "already-invited",
];

export class InviteRejectedError extends Error {
  readonly reason: InviteRejectionReason;

  constructor(reason: InviteRejectionReason) {
    super("The server rejected the invitation");
    this.name = "InviteRejectedError";
    this.reason = reason;
  }
}

function unexpectedShape(): Error {
  return new Error("The invitations response has an unexpected shape");
}

function readData(body: unknown): unknown {
  return isRecord(body) ? body.data : null;
}

function readRole(value: unknown): AssignableRole {
  const role = readAssignableRole(value);
  if (role === null) throw unexpectedShape();
  return role;
}

export function toOrganizationInvitation(
  value: unknown,
): OrganizationInvitation {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.email !== "string" ||
    typeof value.invitedByName !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw unexpectedShape();
  }
  return {
    _id: value._id,
    email: value.email,
    role: readRole(value.role),
    invitedByName: value.invitedByName,
    expiresAt: value.expiresAt,
  };
}

export function toPendingInvitation(value: unknown): PendingInvitation {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    !isRecord(value.organization) ||
    typeof value.organization._id !== "string" ||
    typeof value.organization.name !== "string" ||
    typeof value.invitedByName !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw unexpectedShape();
  }
  return {
    _id: value._id,
    organization: {
      _id: value.organization._id,
      name: value.organization.name,
    },
    role: readRole(value.role),
    invitedByName: value.invitedByName,
    expiresAt: value.expiresAt,
  };
}

function readInviteRejection(error: unknown): InviteRejectionReason | null {
  if (!isAxiosError(error) || error.response === undefined) return null;
  const { status, data } = error.response;
  if (status !== BAD_REQUEST_STATUS && status !== CONFLICT_STATUS) return null;
  const reason = isRecord(data) ? data.reason : null;
  const match = INVITE_REJECTION_REASONS.find(
    (candidate) => candidate === reason,
  );
  return match === undefined ? null : match;
}

export const fetchOrganizationInvitations = async (
  organizationId: string,
  signal: AbortSignal,
): Promise<readonly OrganizationInvitation[]> => {
  const response = await api.get<unknown>(
    "/organizations/members/invitations/byOrganization",
    { params: { organizationId }, signal, timeout: READ_TIMEOUT_MS },
  );
  const data = readData(response.data);
  if (!Array.isArray(data)) throw unexpectedShape();
  return data.map(toOrganizationInvitation);
};

export const fetchPendingInvitations = async (
  signal: AbortSignal,
): Promise<readonly PendingInvitation[]> => {
  const response = await api.get<unknown>(
    "/organizations/members/invitations/mine",
    { signal, timeout: READ_TIMEOUT_MS },
  );
  const data = readData(response.data);
  if (!Array.isArray(data)) throw unexpectedShape();
  return data.map(toPendingInvitation);
};

export interface CreateInvitationInput {
  readonly organizationId: string;
  readonly email: string;
  readonly role: AssignableRole;
}

export const createInvitation = async (
  input: CreateInvitationInput,
): Promise<OrganizationInvitation> => {
  try {
    const response = await api.post<unknown>(
      "/organizations/members/invitations/create",
      input,
      { timeout: INVITATION_WRITE_TIMEOUT_MS },
    );
    return toOrganizationInvitation(readData(response.data));
  } catch (error) {
    const reason = readInviteRejection(error);
    if (reason !== null) throw new InviteRejectedError(reason);
    throw error;
  }
};

export const acceptInvitation = async (
  invitationId: string,
): Promise<OrganizationSummary> => {
  const response = await api.post<unknown>(
    "/organizations/members/invitations/accept",
    { invitationId },
    { timeout: INVITATION_WRITE_TIMEOUT_MS },
  );
  return toOrganizationSummary(readData(response.data));
};

async function postInvitationAnswer(
  path: string,
  invitationId: string,
): Promise<string> {
  const response = await api.post<unknown>(
    path,
    { invitationId },
    { timeout: INVITATION_WRITE_TIMEOUT_MS },
  );
  const data = readData(response.data);
  if (!isRecord(data) || typeof data.invitationId !== "string") {
    throw unexpectedShape();
  }
  return data.invitationId;
}

export const rejectInvitation = (invitationId: string): Promise<string> =>
  postInvitationAnswer(
    "/organizations/members/invitations/reject",
    invitationId,
  );

export const cancelInvitation = (invitationId: string): Promise<string> =>
  postInvitationAnswer(
    "/organizations/members/invitations/cancel",
    invitationId,
  );
