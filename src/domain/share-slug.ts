import { isEntityId } from "./ids";

export type ShareSlugKind = "organization" | "project";

export const SHARE_SLUG_MIN_LENGTH = 3;

export const SHARE_SLUG_MAX_LENGTH = {
  organization: 40,
  project: 60,
} as const satisfies Record<ShareSlugKind, number>;

export const RESERVED_ORGANIZATION_SLUGS: readonly string[] = [
  "api",
  "app",
  "o",
  "en",
  "es",
  "new",
  "settings",
  "project",
  "projects",
  "login",
  "signup",
  "guest",
  "oauth",
  "admin",
  "www",
  "pixel-kit",
  "pixelkit",
  "help",
  "support",
  "tutorials",
  "docs",
  "security",
  "privacy",
  "terms",
  "sitemap",
  "robots",
  "well-known",
  "static",
  "next",
];

export const RESERVED_PROJECT_SLUGS: readonly string[] = [
  "new",
  "settings",
  "edit",
  "api",
  "project",
  "projects",
  "pages",
  "og",
  "remix",
  "embed",
  "preview",
];

const RESERVED_BY_KIND = {
  organization: RESERVED_ORGANIZATION_SLUGS,
  project: RESERVED_PROJECT_SLUGS,
} as const satisfies Record<ShareSlugKind, readonly string[]>;

const FALLBACK_BY_KIND = {
  organization: "team",
  project: "design",
} as const satisfies Record<ShareSlugKind, string>;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const COMBINING_MARKS = /[\u0300-\u036f]/g;

const NON_SLUG_RUNS = /[^a-z0-9]+/g;

const EDGE_HYPHENS = /^-+|-+$/g;

const FIRST_NUMBERED_SUFFIX = 2;

export type ShareSlugFormatError =
  | "too-short"
  | "too-long"
  | "invalid-characters";

export type ShareSlugError = ShareSlugFormatError | "reserved";

export type ShareSlugCheck =
  | { readonly kind: "valid"; readonly slug: string }
  | { readonly kind: "invalid"; readonly reason: ShareSlugError };

export type ShareSlugFormatCheck =
  | { readonly kind: "valid"; readonly slug: string }
  | { readonly kind: "invalid"; readonly reason: ShareSlugFormatError };

export type SlugClaimDecision =
  | { readonly kind: "claim" }
  | { readonly kind: "reuse" }
  | { readonly kind: "taken" };

export function normalizeShareSlug(value: string): string {
  return value.trim().toLowerCase();
}

export function checkShareSlugFormat(
  kind: ShareSlugKind,
  value: unknown,
): ShareSlugFormatCheck {
  if (typeof value !== "string") {
    return { kind: "invalid", reason: "invalid-characters" };
  }
  const slug = normalizeShareSlug(value);
  if (slug.length < SHARE_SLUG_MIN_LENGTH) {
    return { kind: "invalid", reason: "too-short" };
  }
  if (slug.length > SHARE_SLUG_MAX_LENGTH[kind]) {
    return { kind: "invalid", reason: "too-long" };
  }
  return SLUG_PATTERN.test(slug)
    ? { kind: "valid", slug }
    : { kind: "invalid", reason: "invalid-characters" };
}

export function isReservedShareSlug(
  kind: ShareSlugKind,
  slug: string,
): boolean {
  return RESERVED_BY_KIND[kind].includes(slug) || isEntityId(slug);
}

export function checkShareSlug(
  kind: ShareSlugKind,
  value: unknown,
): ShareSlugCheck {
  const format = checkShareSlugFormat(kind, value);
  if (format.kind === "invalid") return format;
  return isReservedShareSlug(kind, format.slug)
    ? { kind: "invalid", reason: "reserved" }
    : format;
}

function trimEdgeHyphens(value: string): string {
  return value.replace(EDGE_HYPHENS, "");
}

function appendSuffix(base: string, suffix: string, max: number): string {
  return `${trimEdgeHyphens(base.slice(0, max - suffix.length))}${suffix}`;
}

export function slugifyShareName(name: string): string {
  return trimEdgeHyphens(
    name
      .normalize("NFKD")
      .replace(COMBINING_MARKS, "")
      .toLowerCase()
      .replace(NON_SLUG_RUNS, "-"),
  );
}

export function suggestShareSlug(kind: ShareSlugKind, name: string): string {
  const max = SHARE_SLUG_MAX_LENGTH[kind];
  const fallback = FALLBACK_BY_KIND[kind];
  const cut = trimEdgeHyphens(slugifyShareName(name).slice(0, max));
  const base = cut === "" ? fallback : cut;
  const padded =
    base.length < SHARE_SLUG_MIN_LENGTH
      ? appendSuffix(base, `-${fallback}`, max)
      : base;
  return isReservedShareSlug(kind, padded)
    ? appendSuffix(padded, `-${fallback}`, max)
    : padded;
}

export function pickFreeSlug(
  base: string,
  taken: ReadonlySet<string>,
  max: number,
): string {
  if (!taken.has(base)) return base;
  const candidate = (number: number) => appendSuffix(base, `-${number}`, max);
  const attempts = Array.from({ length: taken.size + 1 }, (_, index) =>
    candidate(index + FIRST_NUMBERED_SUFFIX),
  );
  return (
    attempts.find((attempt) => !taken.has(attempt)) ??
    candidate(taken.size + FIRST_NUMBERED_SUFFIX)
  );
}

export function decideSlugClaim(
  existing: { readonly targetId: string } | null,
  requester: string,
): SlugClaimDecision {
  if (existing === null) return { kind: "claim" };
  return existing.targetId === requester
    ? { kind: "reuse" }
    : { kind: "taken" };
}
