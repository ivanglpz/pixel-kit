import { isRecord } from "@/editor/document";
import type {
  PublicGalleryPage,
  PublicGalleryProject,
} from "@/domain/organization-visibility";
const PUBLIC_GALLERY_ENDPOINT = "/api/organizations/public/projects";

const PUBLIC_GALLERY_TIMEOUT_MS = 15_000;

function toGalleryProject(value: unknown): PublicGalleryProject | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.path !== "string" ||
    typeof value.name !== "string" ||
    typeof value.previewUrl !== "string" ||
    (value.updatedAt !== null && typeof value.updatedAt !== "string")
  ) {
    return null;
  }
  return {
    id: value.id,
    path: value.path,
    name: value.name,
    previewUrl: value.previewUrl,
    prompt: typeof value.prompt === "string" ? value.prompt : "",
    updatedAt: value.updatedAt,
  };
}

export function toPublicGalleryPage(value: unknown): PublicGalleryPage {
  const data = isRecord(value) ? value.data : null;
  if (
    !isRecord(data) ||
    !Array.isArray(data.projects) ||
    (data.nextCursor !== null && typeof data.nextCursor !== "string")
  ) {
    throw new Error("The public gallery response has an unexpected shape");
  }
  return {
    projects: data.projects.flatMap((project: unknown) => {
      const parsed = toGalleryProject(project);
      return parsed === null ? [] : [parsed];
    }),
    nextCursor: data.nextCursor,
  };
}

export const fetchPublicGalleryPage = async (
  slug: string,
  cursor: string,
  signal: AbortSignal,
): Promise<PublicGalleryPage> => {
  const query = new URLSearchParams({ slug, cursor });
  const response = await fetch(`${PUBLIC_GALLERY_ENDPOINT}?${query}`, {
    signal: AbortSignal.any([
      signal,
      AbortSignal.timeout(PUBLIC_GALLERY_TIMEOUT_MS),
    ]),
    credentials: "omit",
  });
  if (!response.ok) {
    throw new Error(`Public gallery request failed (${response.status})`);
  }
  return toPublicGalleryPage(await response.json());
};
