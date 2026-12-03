import { readOrganizationSlugParam } from "./organization-slug";
import {
  decodePublicGalleryCursor,
  type PublicGalleryCursor,
} from "./public-gallery-cursor";

export type PublicGalleryQuery =
  | {
      readonly kind: "valid";
      readonly slug: string;
      readonly cursor: PublicGalleryCursor | null;
    }
  | { readonly kind: "invalid" };

export function parsePublicGalleryQuery(
  slugParam: string | readonly string[] | undefined,
  cursorParam: string | readonly string[] | undefined,
): PublicGalleryQuery {
  const slug = readOrganizationSlugParam(slugParam);
  const cursor = decodePublicGalleryCursor(cursorParam);
  return slug === null || (cursorParam !== undefined && cursor === null)
    ? { kind: "invalid" }
    : { kind: "valid", slug, cursor };
}
