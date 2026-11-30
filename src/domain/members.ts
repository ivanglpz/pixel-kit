import type { OrganizationInvitation } from "./invitations";
import { isInvitationExpired } from "./invitations";
import type { OrganizationRole } from "./organization-permissions";
import { normalizeSearchText } from "./project-list";

const DAY_MS = 24 * 60 * 60 * 1000;
const NO_NAME_INITIAL = "?";

export interface OrganizationMember {
  readonly userId: string;
  readonly fullName: string;
  readonly email: string;
  readonly photoUrl: string | null;
  readonly role: OrganizationRole;
}

function matchesQuery(texts: readonly string[], normalizedQuery: string) {
  return texts.some((text) =>
    normalizeSearchText(text).includes(normalizedQuery),
  );
}

export function filterMembers<
  T extends Pick<OrganizationMember, "fullName" | "email">,
>(members: readonly T[], query: string): readonly T[] {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery === "") return members;
  return members.filter((member) =>
    matchesQuery([member.fullName, member.email], normalizedQuery),
  );
}

export function filterInvitations<
  T extends Pick<OrganizationInvitation, "email">,
>(invitations: readonly T[], query: string): readonly T[] {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery === "") return invitations;
  return invitations.filter((invitation) =>
    matchesQuery([invitation.email], normalizedQuery),
  );
}

export function invitationDaysLeft(
  expiresAt: string,
  now: Date,
): number | null {
  const expiry = new Date(expiresAt);
  if (Number.isNaN(expiry.getTime()) || isInvitationExpired(expiry, now)) {
    return null;
  }
  return Math.ceil((expiry.getTime() - now.getTime()) / DAY_MS);
}

export function getMemberInitial(fullName: string): string {
  const initial = fullName.trim().charAt(0).toUpperCase();
  return initial === "" ? NO_NAME_INITIAL : initial;
}

export function replaceMemberRole(
  members: readonly OrganizationMember[],
  userId: string,
  role: OrganizationRole,
): readonly OrganizationMember[] {
  return members.map((member) =>
    member.userId === userId ? { ...member, role } : member,
  );
}

export function removeMember(
  members: readonly OrganizationMember[],
  userId: string,
): readonly OrganizationMember[] {
  return members.filter((member) => member.userId !== userId);
}
