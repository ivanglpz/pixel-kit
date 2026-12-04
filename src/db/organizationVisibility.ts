import { isEntityId } from "@/domain/ids";
import type {
  OrganizationVisibility,
  OrganizationVisibilityInput,
} from "@/domain/organization-visibility";
import { readOrganizationVisibility } from "@/domain/organization-visibility";
import { checkSlugCooldown } from "@/domain/share-slug-cooldown";
import { getDatabase } from "./ports/database";
import { transactOrSlugTaken } from "./slugRetry";
import type { VisibilityRecord } from "./ports/records";

export type VisibilityUpdateResult =
  | { readonly kind: "updated"; readonly visibility: OrganizationVisibility }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "slug-cooldown"; readonly availableAt: Date }
  | { readonly kind: "not-found" };

export async function findOrganizationVisibility(
  organizationId: string,
): Promise<OrganizationVisibility | null> {
  if (!isEntityId(organizationId)) return null;
  const db = await getDatabase();
  const organization = await db.organizations.findById(organizationId);
  return organization === null
    ? null
    : readOrganizationVisibility(organization, new Date());
}

function toVisibilityRecord(
  visibility: OrganizationVisibilityInput,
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
  visibility: OrganizationVisibilityInput,
): Promise<VisibilityUpdateResult> {
  if (!isEntityId(organizationId)) return { kind: "not-found" };
  const db = await getDatabase();
  const now = new Date();
  const result = await transactOrSlugTaken(db, async (tx) => {
    const current = await tx.organizations.findById(organizationId);
    if (current === null) return { kind: "not-found" } as const;
    const changesSlug =
      current.slug !== null && current.slug !== visibility.slug;
    const cooldown = changesSlug
      ? checkSlugCooldown(now, current.slugChangeCount, current.slugChangedAt)
      : ({ kind: "allowed" } as const);
    if (cooldown.kind === "wait") {
      return {
        kind: "slug-cooldown",
        availableAt: cooldown.availableAt,
      } as const;
    }
    return tx.organizations.updateVisibility(
      organizationId,
      toVisibilityRecord(visibility),
      now,
    );
  });
  return result.kind === "updated"
    ? {
        kind: "updated",
        visibility: readOrganizationVisibility(result.organization, now),
      }
    : result;
}
