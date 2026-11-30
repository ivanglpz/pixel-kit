import type { AssignableRole } from "./organization-permissions";
import { readAssignableRole } from "./organization-permissions";

export const DEFAULT_INVITE_ROLE: AssignableRole = "editor";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL_MAX_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type InvitationInvalidReason = "invalid-email" | "role-not-allowed";

export type InvitationValidation =
  | {
      readonly kind: "valid";
      readonly email: string;
      readonly role: AssignableRole;
    }
  | { readonly kind: "invalid"; readonly reason: InvitationInvalidReason };

export type InvitationConflictReason = "already-member" | "already-invited";

export interface OrganizationInvitation {
  readonly _id: string;
  readonly email: string;
  readonly role: AssignableRole;
  readonly invitedByName: string;
  readonly expiresAt: string;
}

export interface PendingInvitation {
  readonly _id: string;
  readonly organization: { readonly _id: string; readonly name: string };
  readonly role: AssignableRole;
  readonly invitedByName: string;
  readonly expiresAt: string;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return email.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(email);
}

export function validateInvitation(input: {
  readonly email: unknown;
  readonly role: unknown;
}): InvitationValidation {
  if (typeof input.email !== "string") {
    return { kind: "invalid", reason: "invalid-email" };
  }
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { kind: "invalid", reason: "invalid-email" };
  }
  if (input.role === undefined || input.role === null) {
    return { kind: "valid", email, role: DEFAULT_INVITE_ROLE };
  }
  const role = readAssignableRole(input.role);
  return role === null
    ? { kind: "invalid", reason: "role-not-allowed" }
    : { kind: "valid", email, role };
}

export function isInvitationExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function computeInvitationExpiry(now: Date): Date {
  return new Date(now.getTime() + INVITATION_TTL_MS);
}

export function removeInvitation<T extends { readonly _id: string }>(
  invitations: readonly T[],
  invitationId: string,
): readonly T[] {
  return invitations.filter((invitation) => invitation._id !== invitationId);
}
