import { canManageOrganizationSettings } from "@/domain/organization-permissions";
import type {
  OrganizationNameInvalidReason,
  OrganizationSummary,
} from "@/domain/organizations";
import { validateOrganizationName } from "@/domain/organizations";
import { findMembership } from "./organizationMembers";
import { getDatabase } from "./ports/database";

export type OrganizationRenameResult =
  | { readonly kind: "renamed"; readonly organization: OrganizationSummary }
  | { readonly kind: "forbidden" }
  | { readonly kind: "not-found" }
  | {
      readonly kind: "invalid";
      readonly reason: OrganizationNameInvalidReason;
    };

export async function renameOrganization(
  userId: string,
  organizationId: unknown,
  name: unknown,
): Promise<OrganizationRenameResult> {
  const membership = await findMembership(userId, organizationId);
  if (membership === null || !canManageOrganizationSettings(membership.role)) {
    return { kind: "forbidden" };
  }
  const validation = validateOrganizationName(name);
  if (validation.kind === "invalid") {
    return { kind: "invalid", reason: validation.reason };
  }
  const db = await getDatabase();
  const renamed = await db.organizations.rename(
    membership.organizationId,
    validation.name,
  );
  return renamed === null
    ? { kind: "not-found" }
    : {
        kind: "renamed",
        organization: {
          _id: renamed.id,
          name: renamed.name,
          role: membership.role,
        },
      };
}

export type RenameBody =
  | { readonly data: OrganizationSummary }
  | { readonly error: string; readonly reason?: string };

export interface RenameReply {
  readonly status: number;
  readonly body: RenameBody;
}

function toReply(result: OrganizationRenameResult): RenameReply {
  switch (result.kind) {
    case "renamed":
      return { status: 200, body: { data: result.organization } };
    case "forbidden":
      return {
        status: 403,
        body: { error: "Not allowed to rename this organization" },
      };
    case "not-found":
      return { status: 404, body: { error: "Organization not found" } };
    case "invalid":
      return {
        status: 400,
        body: { error: "Invalid organization name", reason: result.reason },
      };
  }
}

export async function renameOrganizationReply(
  userId: string,
  input: { readonly organizationId: unknown; readonly name: unknown },
): Promise<RenameReply> {
  return toReply(
    await renameOrganization(userId, input.organizationId, input.name),
  );
}
