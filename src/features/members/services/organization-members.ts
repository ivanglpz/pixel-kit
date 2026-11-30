import { isRecord } from "@/editor/document";
import type { OrganizationMember } from "@/domain/members";
import type { AssignableRole } from "@/domain/organization-permissions";
import {
  readAssignableRole,
  readOrganizationRole,
} from "@/domain/organization-permissions";
import { api } from "@/services/axios";

const READ_TIMEOUT_MS = 30_000;
const MEMBER_WRITE_TIMEOUT_MS = 15 * 1000;

function unexpectedShape(): Error {
  return new Error("The members response has an unexpected shape");
}

function readData(body: unknown): unknown {
  return isRecord(body) ? body.data : null;
}

function readPhotoUrl(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function toOrganizationMember(value: unknown): OrganizationMember {
  if (
    !isRecord(value) ||
    typeof value.userId !== "string" ||
    typeof value.fullName !== "string" ||
    typeof value.email !== "string"
  ) {
    throw unexpectedShape();
  }
  const role = readOrganizationRole(value.role);
  if (role === null) throw unexpectedShape();
  return {
    userId: value.userId,
    fullName: value.fullName,
    email: value.email,
    photoUrl: readPhotoUrl(value.photoUrl),
    role,
  };
}

export const fetchOrganizationMembers = async (
  organizationId: string,
  signal: AbortSignal,
): Promise<readonly OrganizationMember[]> => {
  const response = await api.get<unknown>("/organizations/members/list", {
    params: { organizationId },
    signal,
    timeout: READ_TIMEOUT_MS,
  });
  const data = readData(response.data);
  if (!Array.isArray(data)) throw unexpectedShape();
  return data.map(toOrganizationMember);
};

export interface UpdateMemberRoleInput {
  readonly organizationId: string;
  readonly memberId: string;
  readonly role: AssignableRole;
}

export interface UpdatedMemberRole {
  readonly memberId: string;
  readonly role: AssignableRole;
}

export const updateMemberRole = async (
  input: UpdateMemberRoleInput,
): Promise<UpdatedMemberRole> => {
  const response = await api.put<unknown>(
    "/organizations/members/updateRole",
    input,
    { timeout: MEMBER_WRITE_TIMEOUT_MS },
  );
  const data = readData(response.data);
  if (!isRecord(data) || typeof data.memberId !== "string") {
    throw unexpectedShape();
  }
  const role = readAssignableRole(data.role);
  if (role === null) throw unexpectedShape();
  return { memberId: data.memberId, role };
};

export interface RemoveMemberInput {
  readonly organizationId: string;
  readonly memberId: string;
}

export const removeOrganizationMember = async (
  input: RemoveMemberInput,
): Promise<string> => {
  const response = await api.post<unknown>(
    "/organizations/members/remove",
    input,
    { timeout: MEMBER_WRITE_TIMEOUT_MS },
  );
  const data = readData(response.data);
  if (!isRecord(data) || typeof data.memberId !== "string") {
    throw unexpectedShape();
  }
  return data.memberId;
};
