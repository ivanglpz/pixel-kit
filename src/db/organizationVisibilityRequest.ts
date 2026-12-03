import { canManageOrganizationSettings } from "@/domain/organization-permissions";
import {
  decideVisibilityUpdate,
  type OrganizationVisibility,
  type VisibilityRejection,
} from "@/domain/organization-visibility";
import { findMembership } from "./organizationMembers";
import {
  findOrganizationVisibility,
  updateOrganizationVisibility,
} from "./organizationVisibility";

type VisibilityErrorReason =
  | VisibilityRejection
  | "not-member"
  | "not-manager"
  | "slug-taken";

export type VisibilityBody =
  | { readonly data: OrganizationVisibility }
  | { readonly error: string; readonly reason?: VisibilityErrorReason };

export interface VisibilityReply {
  readonly status: number;
  readonly body: VisibilityBody;
}

function fail(
  status: number,
  error: string,
  reason?: VisibilityErrorReason,
): VisibilityReply {
  return {
    status,
    body: reason === undefined ? { error } : { error, reason },
  };
}

export async function readVisibility(
  userId: string,
  organizationId: unknown,
): Promise<VisibilityReply> {
  const membership = await findMembership(userId, organizationId);
  if (membership === null) {
    return fail(403, "Not a member of this organization", "not-member");
  }
  const visibility = await findOrganizationVisibility(
    membership.organizationId,
  );
  return visibility === null
    ? fail(404, "Organization not found")
    : { status: 200, body: { data: visibility } };
}

export async function writeVisibility(
  userId: string,
  input: {
    readonly organizationId: unknown;
    readonly isPublic: unknown;
    readonly slug: unknown;
    readonly description: unknown;
    readonly websiteUrl: unknown;
  },
): Promise<VisibilityReply> {
  const membership = await findMembership(userId, input.organizationId);
  if (membership === null || !canManageOrganizationSettings(membership.role)) {
    return fail(
      403,
      "Not allowed to change the organization visibility",
      "not-manager",
    );
  }
  const decision = decideVisibilityUpdate(input);
  if (decision.kind === "invalid") {
    return fail(400, "Invalid visibility", decision.reason);
  }
  const result = await updateOrganizationVisibility(
    membership.organizationId,
    decision.visibility,
  );
  if (result.kind === "slug-taken") {
    return fail(409, "That address is already taken", "slug-taken");
  }
  return result.kind === "not-found"
    ? fail(404, "Organization not found")
    : { status: 200, body: { data: result.visibility } };
}
