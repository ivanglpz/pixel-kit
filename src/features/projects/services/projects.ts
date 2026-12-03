import type { IProject } from "@/domain/types";
import { api } from "@/services/axios";

export const duplicateProject = async (id: string): Promise<IProject> => {
  return api.post(`/projects/duplicate`, { id }).then((e) => e.data?.data);
};

export const remixProject = async (input: {
  readonly projectId: string;
  readonly organizationId: string;
}): Promise<IProject> => {
  return api
    .post(`/projects/remix`, {
      id: input.projectId,
      organizationId: input.organizationId,
    })
    .then((e) => e.data?.data);
};

export const createProject = async (
  payload: Pick<IProject, "name"> & { readonly organization: string },
): Promise<IProject> => {
  return api.post(`/projects/create`, payload).then((e) => e.data?.data);
};

export const deleteProject = async (id: string) => {
  return api.delete(`/projects/delete?id=${id}`).then((e) => e.data?.data);
};
