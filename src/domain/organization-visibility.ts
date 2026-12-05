import {
  checkShareSlug,
  checkShareSlugFormat,
  type ShareSlugError,
} from "./share-slug";
import { nextSlugChangeAllowedAt } from "./share-slug-cooldown";

export const ORGANIZATION_DESCRIPTION_MAX_LENGTH = 280;
export const ORGANIZATION_WEBSITE_MAX_LENGTH = 200;

const WEBSITE_PROTOCOLS: readonly string[] = ["http:", "https:"];

export interface OrganizationVisibility {
  readonly isPublic: boolean;
  readonly slug: string | null;
  readonly slugChangeAvailableAt: string | null;
  readonly description: string;
  readonly websiteUrl: string;
}

export interface OrganizationVisibilityInput
  extends Omit<OrganizationVisibility, "slug" | "slugChangeAvailableAt"> {
  readonly slug: string;
}

export interface PublicGalleryProject {
  readonly id: string;
  readonly path: string;
  readonly name: string;
  readonly previewUrl: string;
  readonly prompt: string;
  readonly updatedAt: string | null;
}

export interface PublicOrganizationProfile {
  readonly name: string;
  readonly slug: string;
  readonly description: string;
  readonly websiteUrl: string;
}

export interface PublicGalleryPage {
  readonly projects: readonly PublicGalleryProject[];
  readonly nextCursor: string | null;
}

export interface PublicOrganizationGallery
  extends PublicOrganizationProfile,
    PublicGalleryPage {
  readonly projectCount: number;
}

export type VisibilityRejection =
  | ShareSlugError
  | "slug-required"
  | "invalid-visibility"
  | "description-too-long"
  | "invalid-website";

export type VisibilityUpdateDecision =
  | {
      readonly kind: "valid";
      readonly visibility: OrganizationVisibilityInput;
    }
  | { readonly kind: "invalid"; readonly reason: VisibilityRejection };

type FieldCheck<T> =
  | { readonly kind: "valid"; readonly value: T }
  | { readonly kind: "invalid"; readonly reason: VisibilityRejection };

function isBlank(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "")
  );
}

function checkSlug(
  value: unknown,
  currentSlug: string | null,
): FieldCheck<string> {
  if (isBlank(value)) return { kind: "invalid", reason: "slug-required" };
  const format = checkShareSlugFormat("organization", value);
  if (format.kind === "valid" && format.slug === currentSlug) {
    return { kind: "valid", value: format.slug };
  }
  const check = checkShareSlug("organization", value);
  return check.kind === "valid"
    ? { kind: "valid", value: check.slug }
    : { kind: "invalid", reason: check.reason };
}

function checkDescription(value: unknown): FieldCheck<string> {
  if (isBlank(value)) return { kind: "valid", value: "" };
  if (typeof value !== "string") {
    return { kind: "invalid", reason: "description-too-long" };
  }
  const description = value.trim();
  return description.length > ORGANIZATION_DESCRIPTION_MAX_LENGTH
    ? { kind: "invalid", reason: "description-too-long" }
    : { kind: "valid", value: description };
}

function parseWebsite(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function isAcceptableWebsite(url: URL | null): url is URL {
  return (
    url !== null &&
    WEBSITE_PROTOCOLS.includes(url.protocol) &&
    url.hostname.includes(".") &&
    url.username === "" &&
    url.password === "" &&
    url.href.length <= ORGANIZATION_WEBSITE_MAX_LENGTH
  );
}

function checkWebsite(value: unknown): FieldCheck<string> {
  if (isBlank(value)) return { kind: "valid", value: "" };
  if (typeof value !== "string") {
    return { kind: "invalid", reason: "invalid-website" };
  }
  const trimmed = value.trim();
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const url = parseWebsite(withProtocol);
  return isAcceptableWebsite(url)
    ? { kind: "valid", value: url.href }
    : { kind: "invalid", reason: "invalid-website" };
}

export function decideVisibilityUpdate(
  input: {
    readonly isPublic: unknown;
    readonly slug: unknown;
    readonly description: unknown;
    readonly websiteUrl: unknown;
  },
  currentSlug: string | null,
): VisibilityUpdateDecision {
  if (typeof input.isPublic !== "boolean") {
    return { kind: "invalid", reason: "invalid-visibility" };
  }
  const slug = checkSlug(input.slug, currentSlug);
  if (slug.kind === "invalid") return slug;
  const description = checkDescription(input.description);
  if (description.kind === "invalid") return description;
  const websiteUrl = checkWebsite(input.websiteUrl);
  if (websiteUrl.kind === "invalid") return websiteUrl;
  return {
    kind: "valid",
    visibility: {
      isPublic: input.isPublic,
      slug: slug.value,
      description: description.value,
      websiteUrl: websiteUrl.value,
    },
  };
}

function readText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function readOrganizationVisibility(
  value: {
    readonly isPublic?: unknown;
    readonly slug?: unknown;
    readonly slugChangeCount?: unknown;
    readonly slugChangedAt?: unknown;
    readonly description?: unknown;
    readonly websiteUrl?: unknown;
  },
  now: Date,
): OrganizationVisibility {
  const slug = typeof value.slug === "string" ? value.slug : null;
  const availableAt = nextSlugChangeAllowedAt(
    typeof value.slugChangeCount === "number" ? value.slugChangeCount : 0,
    value.slugChangedAt instanceof Date ? value.slugChangedAt : null,
  );
  return {
    isPublic: value.isPublic === true && slug !== null,
    slug,
    slugChangeAvailableAt:
      availableAt !== null && availableAt.getTime() > now.getTime()
        ? availableAt.toISOString()
        : null,
    description: readText(value.description),
    websiteUrl: readText(value.websiteUrl),
  };
}

export function readPublicOrganizationProfile(value: {
  readonly name?: unknown;
  readonly slug?: unknown;
  readonly description?: unknown;
  readonly websiteUrl?: unknown;
}): PublicOrganizationProfile | null {
  if (typeof value.slug !== "string") return null;
  return {
    name: readText(value.name),
    slug: value.slug,
    description: readText(value.description),
    websiteUrl: readText(value.websiteUrl),
  };
}

export function websiteLabel(websiteUrl: string): string {
  const url = parseWebsite(websiteUrl);
  if (url === null) return websiteUrl;
  const path = url.pathname === "/" ? "" : url.pathname;
  return `${url.hostname.replace(/^www\./, "")}${path}`;
}

export type VisibilityField = "slug" | "description" | "websiteUrl" | "form";

const FIELD_BY_REASON: Readonly<Record<VisibilityRejection, VisibilityField>> =
  {
    "too-short": "slug",
    "too-long": "slug",
    "invalid-characters": "slug",
    "slug-required": "slug",
    reserved: "slug",
    "invalid-visibility": "form",
    "description-too-long": "description",
    "invalid-website": "websiteUrl",
  };

export function visibilityErrorField(
  reason: VisibilityRejection | "slug-taken" | "slug-cooldown" | "failed",
): VisibilityField {
  if (reason === "slug-taken" || reason === "slug-cooldown") return "slug";
  if (reason === "failed") return "form";
  return FIELD_BY_REASON[reason];
}
