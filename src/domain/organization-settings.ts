import type {
  OrganizationVisibilityInput,
  VisibilityRejection,
} from "./organization-visibility";
import { decideVisibilityUpdate } from "./organization-visibility";
import { validateOrganizationName } from "./organizations";

export interface GalleryDraft {
  readonly isPublic: boolean;
  readonly slug: string;
  readonly description: string;
  readonly websiteUrl: string;
}

export type SettingsSaveDecision =
  | { readonly kind: "nothing" }
  | { readonly kind: "invalid-name" }
  | { readonly kind: "invalid-gallery"; readonly reason: VisibilityRejection }
  | {
      readonly kind: "ready";
      readonly name: string | null;
      readonly gallery: OrganizationVisibilityInput | null;
    };

export function isSameGalleryDraft(a: GalleryDraft, b: GalleryDraft): boolean {
  return (
    a.isPublic === b.isPublic &&
    a.slug === b.slug &&
    a.description === b.description &&
    a.websiteUrl === b.websiteUrl
  );
}

export function decideSettingsSave(input: {
  readonly name: string;
  readonly savedName: string;
  readonly gallery: GalleryDraft;
  readonly savedGallery: GalleryDraft;
  readonly currentSlug: string | null;
}): SettingsSaveDecision {
  const name = validateOrganizationName(input.name);
  if (name.kind === "invalid") return { kind: "invalid-name" };
  const nameChanged = name.name !== input.savedName;
  const gallery = isSameGalleryDraft(input.gallery, input.savedGallery)
    ? null
    : decideVisibilityUpdate(input.gallery, input.currentSlug);
  if (gallery?.kind === "invalid") {
    return { kind: "invalid-gallery", reason: gallery.reason };
  }
  if (!nameChanged && gallery === null) return { kind: "nothing" };
  return {
    kind: "ready",
    name: nameChanged ? name.name : null,
    gallery: gallery === null ? null : gallery.visibility,
  };
}
