import type { IProject } from "@/db/ports/records";
import { isRecord } from "@/editor/document";
import { api } from "./axios";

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
