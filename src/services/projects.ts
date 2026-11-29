import type { IProject, IProjectWithData } from "@/db/schemas/types";
import { isRecord, type ProjectChanges } from "@/editor/document";
import { isAxiosError } from "axios";
import { api } from "./axios";

const SAVE_CHANGES_TIMEOUT_MS = 30_000;
const REVISION_TIMEOUT_MS = 10_000;
const PROJECT_TIMEOUT_MS = 30_000;

export interface SavedChanges {
  readonly rev: number;
  readonly updatedAt: string;
}

export interface ProjectDocumentPayload {
  readonly rev: number;
  readonly summary: IProject;
  readonly document: unknown;
  readonly droppedCount: number;
}

interface ProjectDocumentResponse {
  readonly data: ProjectDocumentPayload;
}

export class ProjectConflictError extends Error {
  constructor() {
    super("The project was changed somewhere else");
  }
}

export const fetchListProjects = async (
  organizationId: string,
): Promise<IProject[]> => {
  const response = await api.get<unknown>(
    `/projects/byList?organizationId=${organizationId}`,
  );
  const projects = isRecord(response.data) ? response.data.data : null;
  if (!Array.isArray(projects)) {
    throw new Error("The projects response has an unexpected shape");
  }
  return projects;
};

export const duplicateProject = async (id: string): Promise<IProject> => {
  return api.post(`/projects/duplicate`, { id }).then((e) => e.data?.data);
};

export const createProject = async (
  payload: Pick<IProject, "name"> & { organization: string },
): Promise<IProject> => {
  return api.post(`/projects/create`, payload).then((e) => e.data?.data);
};

export const fetchProjectDocument = async (
  id: string,
  signal: AbortSignal | null,
): Promise<ProjectDocumentPayload> => {
  const response = await api.get<ProjectDocumentResponse>(
    `/projects/${id}/document`,
    {
      timeout: PROJECT_TIMEOUT_MS,
      ...(signal === null ? {} : { signal }),
    },
  );
  return response.data.data;
};

export type UpdateProjectPayload = Pick<IProject, "_id" | "name" | "isPublic">;

export type UpdateProjectPreviewPayload = Pick<IProject, "_id" | "previewUrl">;

export const updateProject = async (
  payload: UpdateProjectPayload | UpdateProjectPreviewPayload,
) => {
  return api.put(`/projects/update`, payload).then((e) => e.data?.data);
};
export const deleteProject = async (id: string) => {
  return api.delete(`/projects/delete?id=${id}`).then((e) => e.data?.data);
};
export const fetchProjectPublicById = async (
  id: string | undefined | null,
): Promise<IProjectWithData> => {
  return api.get(`/projects/byPublicId?id=${id}`).then((e) => e.data?.data);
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
