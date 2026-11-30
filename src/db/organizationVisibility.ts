import { isEntityId } from "@/domain/ids";
import type { OrganizationVisibility } from "@/domain/organization-visibility";
import { readOrganizationVisibility } from "@/domain/organization-visibility";
import { getDatabase } from "./ports/database";
import type { VisibilityRecord } from "./ports/records";

export type VisibilityUpdateResult =
  | { readonly kind: "updated"; readonly visibility: OrganizationVisibility }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "not-found" };

export async function findOrganizationVisibility(
  organizationId: string,
): Promise<OrganizationVisibility | null> {
  if (!isEntityId(organizationId)) return null;
  const db = await getDatabase();
  const organization = await db.organizations.findById(organizationId);
  return organization === null
    ? null
    : readOrganizationVisibility(organization);
}

function toVisibilityRecord(
  visibility: OrganizationVisibility,
): VisibilityRecord {
  return {
    isPublic: visibility.isPublic,
    slug: visibility.slug,
    description: visibility.description === "" ? null : visibility.description,
    websiteUrl: visibility.websiteUrl === "" ? null : visibility.websiteUrl,
  };
}

export async function updateOrganizationVisibility(
  organizationId: string,
  visibility: OrganizationVisibility,
): Promise<VisibilityUpdateResult> {
  if (!isEntityId(organizationId)) return { kind: "not-found" };
  const db = await getDatabase();
  const result = await db.organizations.updateVisibility(
    organizationId,
    toVisibilityRecord(visibility),
  );
  return result.kind === "updated"
    ? {
        kind: "updated",
        visibility: readOrganizationVisibility(result.organization),
      }
    : result;
}
