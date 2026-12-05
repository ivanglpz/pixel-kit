import {
  SHARE_SLUG_MAX_LENGTH,
  SHARE_SLUG_MIN_LENGTH,
  checkShareSlugFormat,
  normalizeShareSlug,
  suggestShareSlug,
  type ShareSlugFormatCheck,
  type ShareSlugFormatError,
} from "./share-slug";

export const ORGANIZATION_SLUG_MIN_LENGTH = SHARE_SLUG_MIN_LENGTH;

export const ORGANIZATION_SLUG_MAX_LENGTH = SHARE_SLUG_MAX_LENGTH.organization;

export type OrganizationSlugError = ShareSlugFormatError;

export type OrganizationSlugCheck = ShareSlugFormatCheck;

export function normalizeOrganizationSlug(value: string): string {
  return normalizeShareSlug(value);
}

export function checkOrganizationSlug(value: unknown): OrganizationSlugCheck {
  return checkShareSlugFormat("organization", value);
}

export function suggestOrganizationSlug(name: string): string {
  return suggestShareSlug("organization", name);
}

export function readOrganizationSlugParam(
  param: string | readonly string[] | undefined,
): string | null {
  const check = checkOrganizationSlug(param);
  return check.kind === "valid" ? check.slug : null;
}
