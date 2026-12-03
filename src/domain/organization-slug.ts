export const ORGANIZATION_SLUG_MIN_LENGTH = 3;

export const ORGANIZATION_SLUG_MAX_LENGTH = 40;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const COMBINING_MARKS = /[\u0300-\u036f]/g;

const NON_SLUG_RUNS = /[^a-z0-9]+/g;

const EDGE_HYPHENS = /^-+|-+$/g;

export type OrganizationSlugError =
  | "too-short"
  | "too-long"
  | "invalid-characters";

export type OrganizationSlugCheck =
  | { readonly kind: "valid"; readonly slug: string }
  | { readonly kind: "invalid"; readonly reason: OrganizationSlugError };

export function normalizeOrganizationSlug(value: string): string {
  return value.trim().toLowerCase();
}

export function checkOrganizationSlug(value: unknown): OrganizationSlugCheck {
  if (typeof value !== "string") {
    return { kind: "invalid", reason: "invalid-characters" };
  }
  const slug = normalizeOrganizationSlug(value);
  if (slug.length < ORGANIZATION_SLUG_MIN_LENGTH) {
    return { kind: "invalid", reason: "too-short" };
  }
  if (slug.length > ORGANIZATION_SLUG_MAX_LENGTH) {
    return { kind: "invalid", reason: "too-long" };
  }
  return SLUG_PATTERN.test(slug)
    ? { kind: "valid", slug }
    : { kind: "invalid", reason: "invalid-characters" };
}

export function suggestOrganizationSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(NON_SLUG_RUNS, "-")
    .replace(EDGE_HYPHENS, "")
    .slice(0, ORGANIZATION_SLUG_MAX_LENGTH)
    .replace(EDGE_HYPHENS, "");
}

export function readOrganizationSlugParam(
  param: string | readonly string[] | undefined,
): string | null {
  const check = checkOrganizationSlug(param);
  return check.kind === "valid" ? check.slug : null;
}
