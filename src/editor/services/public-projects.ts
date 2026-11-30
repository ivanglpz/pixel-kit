import { isRecord } from "@/editor/document";
import {
  publicPagePath,
  publicProjectIndexPath,
  type PublicAuthor,
  type PublicPageEntry,
  type PublicProjectIndex,
} from "@/domain/public-project";

const PUBLIC_PROJECT_TIMEOUT_MS = 30_000;

export interface PublicPageResponse {
  readonly rev: number;
  readonly document: unknown;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function toPageEntry(value: unknown): PublicPageEntry | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string"
  ) {
    return null;
  }
  return { id: value.id, name: value.name };
}

function toAuthor(value: unknown): PublicAuthor | null {
  if (!isRecord(value) || typeof value.fullName !== "string") return null;
  return {
    fullName: value.fullName,
    photoUrl: typeof value.photoUrl === "string" ? value.photoUrl : null,
  };
}

function toPublicProjectIndex(body: unknown): PublicProjectIndex {
  const data = isRecord(body) ? body.data : null;
  if (
    !isRecord(data) ||
    typeof data.id !== "string" ||
    typeof data.name !== "string" ||
    typeof data.rev !== "number" ||
    !Array.isArray(data.pages) ||
    !isNullableString(data.organizationId) ||
    !isNullableString(data.initialPageId)
  ) {
    throw new Error("The public project response has an unexpected shape");
  }
  return {
    id: data.id,
    name: data.name,
    rev: data.rev,
    organizationId: data.organizationId,
    author: toAuthor(data.author),
    pages: data.pages.flatMap((page: unknown) => {
      const entry = toPageEntry(page);
      return entry === null ? [] : [entry];
    }),
    initialPageId: data.initialPageId,
  };
}

function toPublicPageResponse(body: unknown): PublicPageResponse {
  const data = isRecord(body) ? body.data : null;
  if (!isRecord(data) || typeof data.rev !== "number") {
    throw new Error("The public page response has an unexpected shape");
  }
  return { rev: data.rev, document: data.document };
}

async function fetchPublicJson(
  path: string,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch(path, {
    signal: AbortSignal.any([
      signal,
      AbortSignal.timeout(PUBLIC_PROJECT_TIMEOUT_MS),
    ]),
    credentials: "same-origin",
  });
  if (!response.ok) {
    throw new Error(`Public project request failed (${response.status})`);
  }
  return response.json();
}

export const fetchPublicProjectIndex = async (
  projectId: string,
  signal: AbortSignal,
): Promise<PublicProjectIndex> =>
  toPublicProjectIndex(
    await fetchPublicJson(publicProjectIndexPath(projectId), signal),
  );

export const fetchPublicPage = async (
  projectId: string,
  pageId: string,
  rev: number,
  signal: AbortSignal,
): Promise<PublicPageResponse> =>
  toPublicPageResponse(
    await fetchPublicJson(publicPagePath(projectId, pageId, rev), signal),
  );
