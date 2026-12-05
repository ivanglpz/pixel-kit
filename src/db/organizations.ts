import { suggestOrganizationSlug } from "@/domain/organization-slug";
import { normalizeRole } from "@/domain/organization-permissions";
import type { OrganizationSummary } from "@/domain/organizations";
import { isEntityId } from "@/domain/ids";
import { transactWithSlugRetry } from "./slugRetry";
import { getDatabase } from "./ports/database";
import type { OrganizationRecord } from "./ports/records";

type OptionalOrganizationField = "slug" | "description" | "websiteUrl";

export type OrganizationResponse = {
  readonly _id: string;
  readonly name: string;
  readonly members: readonly { readonly user: string; readonly role: string }[];
  readonly isPublic: boolean;
} & Partial<Readonly<Record<OptionalOrganizationField, string>>>;

export function toOrganizationResponse(
  organization: OrganizationRecord,
): OrganizationResponse {
  const optional = Object.fromEntries(
    [
      ["slug", organization.slug],
      ["description", organization.description],
      ["websiteUrl", organization.websiteUrl],
    ].filter(([, value]) => value !== null),
  );
  return {
    _id: organization.id,
    name: organization.name,
    members: organization.members.map((member) => ({
      user: member.userId,
      role: member.role,
    })),
    isPublic: organization.isPublic,
    ...optional,
  };
}

export async function createOrganization(
  userId: string,
  name: string,
): Promise<OrganizationSummary> {
  const db = await getDatabase();
  const organization = await transactWithSlugRetry(db, (tx) =>
    tx.organizations.create({
      name,
      slugBase: suggestOrganizationSlug(name),
      ownerId: userId,
    }),
  );
  return { _id: organization.id, name, role: "owner" };
}

export async function renameOwnedOrganization(
  organizationId: string,
  ownerId: string,
  name: string,
): Promise<OrganizationResponse | null> {
  const db = await getDatabase();
  const organization = await db.organizations.renameOwned(
    organizationId,
    ownerId,
    name,
  );
  return organization === null ? null : toOrganizationResponse(organization);
}

export async function listUserOrganizations(
  userId: string,
): Promise<readonly OrganizationSummary[]> {
  if (!isEntityId(userId)) return [];
  const db = await getDatabase();
  const organizations = await db.organizations.listForUser(userId);
  return organizations.flatMap((organization) => {
    const member = organization.members.find(
      (candidate) => candidate.userId === userId,
    );
    return member === undefined
      ? []
      : [
          {
            _id: organization.id,
            name: organization.name,
            role: normalizeRole(member.role),
          },
        ];
  });
}
