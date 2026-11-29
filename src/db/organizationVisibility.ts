import { isValidObjectId } from "mongoose";
import type { OrganizationVisibility } from "@/utils/organizationVisibility";
import { readOrganizationVisibility } from "@/utils/organizationVisibility";
import { Organization } from "./schemas/organizations";

const DUPLICATE_KEY_ERROR_CODE = 11000;

const VISIBILITY_FIELDS = "isPublic slug description websiteUrl";

interface StoredVisibility {
  readonly isPublic?: unknown;
  readonly slug?: unknown;
  readonly description?: unknown;
  readonly websiteUrl?: unknown;
}

export type VisibilityUpdateResult =
  | { readonly kind: "updated"; readonly visibility: OrganizationVisibility }
  | { readonly kind: "slug-taken" }
  | { readonly kind: "not-found" };

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === DUPLICATE_KEY_ERROR_CODE
  );
}

export async function findOrganizationVisibility(
  organizationId: string,
): Promise<OrganizationVisibility | null> {
  if (!isValidObjectId(organizationId)) return null;
  const organization = await Organization.findById(organizationId)
    .select(VISIBILITY_FIELDS)
    .lean<StoredVisibility>();
  return organization === null
    ? null
    : readOrganizationVisibility(organization);
}

function toUpdate(visibility: OrganizationVisibility) {
  const optional = {
    slug: visibility.slug,
    description: visibility.description === "" ? null : visibility.description,
    websiteUrl: visibility.websiteUrl === "" ? null : visibility.websiteUrl,
  };
  const entries = Object.entries(optional);
  return {
    $set: {
      isPublic: visibility.isPublic,
      ...Object.fromEntries(entries.filter(([, value]) => value !== null)),
    },
    $unset: Object.fromEntries(
      entries.filter(([, value]) => value === null).map(([key]) => [key, 1]),
    ),
  };
}

async function isSlugTakenByAnother(
  organizationId: string,
  slug: string | null,
): Promise<boolean> {
  if (slug === null) return false;
  const existing = await Organization.exists({
    slug,
    _id: { $ne: organizationId },
  });
  return existing !== null;
}

export async function updateOrganizationVisibility(
  organizationId: string,
  visibility: OrganizationVisibility,
): Promise<VisibilityUpdateResult> {
  if (!isValidObjectId(organizationId)) return { kind: "not-found" };
  if (await isSlugTakenByAnother(organizationId, visibility.slug)) {
    return { kind: "slug-taken" };
  }
  try {
    const organization = await Organization.findByIdAndUpdate(
      organizationId,
      toUpdate(visibility),
      { new: true, runValidators: true },
    )
      .select(VISIBILITY_FIELDS)
      .lean<StoredVisibility>();
    return organization === null
      ? { kind: "not-found" }
      : {
          kind: "updated",
          visibility: readOrganizationVisibility(organization),
        };
  } catch (error) {
    if (isDuplicateKeyError(error)) return { kind: "slug-taken" };
    throw error;
  }
}
