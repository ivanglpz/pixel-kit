import type { OrganizationRole } from "./organization-permissions";

export interface OrganizationSummary {
  readonly _id: string;
  readonly name: string;
  readonly role: OrganizationRole;
}

export const ORGANIZATION_NAME_MAX_LENGTH = 60;

export type OrganizationNameInvalidReason = "empty" | "too-long" | "not-text";

export type OrganizationNameValidation =
  | { readonly kind: "valid"; readonly name: string }
  | {
      readonly kind: "invalid";
      readonly reason: OrganizationNameInvalidReason;
    };

export function validateOrganizationName(
  value: unknown,
): OrganizationNameValidation {
  if (typeof value !== "string") return { kind: "invalid", reason: "not-text" };
  const name = value.trim();
  if (name === "") return { kind: "invalid", reason: "empty" };
  if (name.length > ORGANIZATION_NAME_MAX_LENGTH) {
    return { kind: "invalid", reason: "too-long" };
  }
  return { kind: "valid", name };
}

export function addOrganization(
  organizations: readonly OrganizationSummary[],
  organization: OrganizationSummary,
): readonly OrganizationSummary[] {
  const exists = organizations.some(
    (candidate) => candidate._id === organization._id,
  );
  if (!exists) return [...organizations, organization];
  return organizations.map((candidate) =>
    candidate._id === organization._id ? organization : candidate,
  );
}
