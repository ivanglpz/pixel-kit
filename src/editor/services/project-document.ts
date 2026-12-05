import { readProjectPrompt } from "@/domain/project-prompt";
import { isAxiosError } from "axios";
import {
  parseAgentEditSummary,
  type AgentEditSummary,
} from "@/domain/agent-edit";
import type { ShareSlugError } from "@/domain/share-slug";
import type { IProject } from "@/domain/types";
import {
  isRecord,
  parseAgentEditUndo,
  parsePageRow,
  type AgentEditUndo,
  type PageRow,
  type ProjectChanges,
} from "@/editor/document";
import { api } from "@/services/axios";
import type { ProjectThumbnail } from "@/domain/assets";
import { asFields, asNumber, asString } from "@/utils/response-shape";

const SAVE_CHANGES_TIMEOUT_MS = 30_000;
const REVISION_TIMEOUT_MS = 10_000;
const PROJECT_TIMEOUT_MS = 30_000;
const THUMBNAIL_UPLOAD_TIMEOUT_MS = 60_000;

export interface SavedChanges {
  readonly rev: number;
  readonly updatedAt: string;
}

export type ProjectSummary = Pick<
  IProject,
  | "_id"
  | "name"
  | "slug"
  | "organizationSlug"
  | "isPublic"
  | "organization"
  | "rev"
  | "coverPageId"
  | "prompt"
>;

export interface ProjectPagesPayload {
  readonly rev: number;
  readonly summary: ProjectSummary;
  readonly currentPageId: string | null;
  readonly pages: readonly PageRow[];
}

export interface ProjectPagePayload {
  readonly rev: number;
  readonly document: unknown;
}

export class ProjectPageMovedError extends Error {
  constructor(readonly rev: number) {
    super("The project has a newer revision");
  }
}

export class ProjectConflictError extends Error {
  constructor() {
    super("The project was changed somewhere else");
  }
}

function toProjectSummary(value: unknown): ProjectSummary | null {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.isPublic !== "boolean" ||
    typeof value.organization !== "string" ||
    typeof value.rev !== "number"
  ) {
    return null;
  }
  return {
    _id: value._id,
    name: value.name,
    slug: typeof value.slug === "string" ? value.slug : null,
    organizationSlug:
      typeof value.organizationSlug === "string"
        ? value.organizationSlug
        : null,
    isPublic: value.isPublic,
    organization: value.organization,
    rev: value.rev,
    coverPageId:
      typeof value.coverPageId === "string" ? value.coverPageId : null,
    prompt: readProjectPrompt(value.prompt),
  };
}

export function toProjectPagesPayload(body: unknown): ProjectPagesPayload {
  const data = isRecord(body) ? body.data : null;
  const summary = isRecord(data) ? toProjectSummary(data.summary) : null;
  if (
    !isRecord(data) ||
    summary === null ||
    typeof data.rev !== "number" ||
    !(data.currentPageId === null || typeof data.currentPageId === "string") ||
    !Array.isArray(data.pages)
  ) {
    throw new Error("The project pages response has an unexpected shape");
  }
  return {
    rev: data.rev,
    summary,
    currentPageId: data.currentPageId,
    pages: data.pages.flatMap((raw: unknown) => {
      const page = parsePageRow(raw);
      return page === null ? [] : [page];
    }),
  };
}

function toProjectPagePayload(body: unknown): ProjectPagePayload {
  const data = isRecord(body) ? body.data : null;
  if (!isRecord(data) || typeof data.rev !== "number") {
    throw new Error("The project page response has an unexpected shape");
  }
  return { rev: data.rev, document: data.document };
}

function readMovedRevision(error: unknown): number | null {
  if (!isAxiosError(error) || error.response?.status !== 409) return null;
  const body: unknown = error.response.data;
  return isRecord(body) && typeof body.rev === "number" ? body.rev : null;
}

function requestOptions(signal: AbortSignal | null) {
  return {
    timeout: PROJECT_TIMEOUT_MS,
    ...(signal === null ? {} : { signal }),
  };
}

export const fetchProjectPages = async (
  projectId: string,
  signal: AbortSignal | null,
): Promise<ProjectPagesPayload> => {
  const response = await api.get<unknown>(
    `/projects/${projectId}/pages`,
    requestOptions(signal),
  );
  return toProjectPagesPayload(response.data);
};

export const fetchProjectPage = async (
  projectId: string,
  pageId: string,
  rev: number,
  signal: AbortSignal | null,
): Promise<ProjectPagePayload> => {
  try {
    const response = await api.get<unknown>(
      `/projects/${projectId}/pages/${encodeURIComponent(pageId)}`,
      { params: { rev }, ...requestOptions(signal) },
    );
    return toProjectPagePayload(response.data);
  } catch (error) {
    const movedRev = readMovedRevision(error);
    if (movedRev !== null) throw new ProjectPageMovedError(movedRev);
    throw error;
  }
};

export type RenameProjectPayload = Pick<IProject, "_id" | "name">;

export type ProjectVisibilityPayload = Pick<IProject, "_id" | "isPublic">;

export type UpdateProjectPreviewPayload = Pick<IProject, "_id" | "previewUrl">;

export interface ProjectSlugPayload {
  readonly _id: string;
  readonly slug: string;
}

export type ProjectSlugReason = "slug-taken" | ShareSlugError;

export class ProjectSlugRejectedError extends Error {
  override readonly name = "ProjectSlugRejectedError";

  constructor(readonly reason: ProjectSlugReason | null) {
    super("The server rejected the project address");
  }
}

const PROJECT_SLUG_REASONS: readonly ProjectSlugReason[] = [
  "too-short",
  "too-long",
  "invalid-characters",
  "reserved",
  "slug-taken",
];

function readSlugReason(body: unknown): ProjectSlugReason | null {
  if (!isRecord(body)) return null;
  return PROJECT_SLUG_REASONS.find((reason) => reason === body.reason) ?? null;
}

export interface SavedProjectSlug {
  readonly slug: string;
  readonly organizationSlug: string | null;
}

function readSavedSlug(body: unknown): SavedProjectSlug {
  const data = isRecord(body) ? body.data : null;
  if (
    !isRecord(data) ||
    typeof data.slug !== "string" ||
    (data.organizationSlug !== null &&
      typeof data.organizationSlug !== "string")
  ) {
    throw new Error("The project address response has an unexpected shape");
  }
  return { slug: data.slug, organizationSlug: data.organizationSlug };
}

export const updateProjectSlug = async (
  payload: ProjectSlugPayload,
): Promise<SavedProjectSlug> => {
  try {
    const response = await api.put<unknown>("/projects/slug", payload, {
      timeout: PROJECT_TIMEOUT_MS,
    });
    return readSavedSlug(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response !== undefined) {
      throw new ProjectSlugRejectedError(readSlugReason(error.response.data));
    }
    throw error;
  }
};

export type ProjectCoverPayload = Pick<IProject, "_id" | "coverPageId">;

export type ProjectPromptPayload = Pick<IProject, "_id" | "prompt">;

export const updateProject = async (
  payload:
    | RenameProjectPayload
    | ProjectVisibilityPayload
    | UpdateProjectPreviewPayload
    | ProjectCoverPayload
    | ProjectPromptPayload,
) => {
  return api.put(`/projects/update`, payload).then((e) => e.data?.data);
};

function readSavedChanges(body: unknown): SavedChanges {
  const saved = isRecord(body) ? body.data : null;
  if (
    !isRecord(saved) ||
    typeof saved.rev !== "number" ||
    typeof saved.updatedAt !== "string"
  ) {
    throw new Error("The save response has an unexpected shape");
  }
  return { rev: saved.rev, updatedAt: saved.updatedAt };
}

export const saveProjectChanges = async (
  projectId: string,
  changes: ProjectChanges,
): Promise<SavedChanges> => {
  try {
    const response = await api.patch<unknown>(
      `/projects/${projectId}/changes`,
      changes,
      { timeout: SAVE_CHANGES_TIMEOUT_MS },
    );
    return readSavedChanges(response.data);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 409) {
      throw new ProjectConflictError();
    }
    throw error;
  }
};

function readRevision(body: unknown): number {
  const data = isRecord(body) ? body.data : null;
  if (!isRecord(data) || typeof data.rev !== "number") {
    throw new Error("The revision response has an unexpected shape");
  }
  return data.rev;
}

export const fetchProjectRevision = async (
  projectId: string,
  signal: AbortSignal,
): Promise<number> => {
  const response = await api.get<unknown>(`/projects/${projectId}/rev`, {
    signal,
    timeout: REVISION_TIMEOUT_MS,
  });
  return readRevision(response.data);
};

function toThumbnail(value: unknown): ProjectThumbnail {
  const what = "thumbnail";
  const data = asFields(asFields(value, what).data, what);
  return {
    url: asString(data.url, what),
    width: asNumber(data.width, what),
    height: asNumber(data.height, what),
    name: asString(data.name, what),
  };
}

export async function uploadProjectThumbnail(params: {
  readonly projectId: string;
  readonly file: File;
}): Promise<ProjectThumbnail> {
  const formData = new FormData();
  formData.append("image", params.file);
  formData.append("projectId", params.projectId);
  const response = await api.post<unknown>("/projects/preview", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: THUMBNAIL_UPLOAD_TIMEOUT_MS,
  });
  return toThumbnail(response.data);
}

export interface AgentEditResult {
  readonly summary: AgentEditSummary | null;
  readonly undo: AgentEditUndo | null;
}

function readAgentEdit(body: unknown): AgentEditResult {
  const data = isRecord(body) ? body.data : null;
  if (!isRecord(data)) {
    throw new Error("The agent edit response has an unexpected shape");
  }
  return {
    summary: parseAgentEditSummary(data.summary),
    undo: parseAgentEditUndo(data.undo),
  };
}

export const fetchAgentEdit = async (
  projectId: string,
  includeUndo: boolean,
  signal: AbortSignal | undefined,
): Promise<AgentEditResult> => {
  const response = await api.get<unknown>(`/projects/${projectId}/agent-edit`, {
    timeout: REVISION_TIMEOUT_MS,
    ...(signal === undefined ? {} : { signal }),
    ...(includeUndo ? { params: { undo: "1" } } : {}),
  });
  return readAgentEdit(response.data);
};
