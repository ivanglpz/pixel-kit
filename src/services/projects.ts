import { IProject } from "@/db/schemas/types";
import type { ProjectChanges } from "@/editor/core/ops";
import { isRecord } from "@/editor/core/schema";
import { isAxiosError } from "axios";
import { api } from "./axios";

const SAVE_CHANGES_TIMEOUT_MS = 30_000;

export interface SavedChanges {
  readonly rev: number;
  readonly updatedAt: string;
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

export const fetchProjectById = async (id: string): Promise<IProject> => {
  return api.get(`/projects/byId?id=${id}`).then((e) => e.data?.data);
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
): Promise<IProject> => {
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
