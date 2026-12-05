import type { IProject } from "@/domain/types";
import { useProjects } from "@/hooks/useProjects";
import {
  toSampleProject,
  useSampleTargetId,
  type SampleProject,
} from "./useSampleProject";

export function findRemixedProject(
  projects: readonly Pick<IProject, "_id" | "name">[] | undefined,
  projectId: string | null,
): SampleProject | null {
  if (projectId === null) return null;
  return toSampleProject(
    projects?.find((project) => project._id === projectId),
  );
}

export function useRemixedProject(
  projectId: string | null,
): SampleProject | null {
  const projects = useProjects(useSampleTargetId());
  return findRemixedProject(projects.data, projectId);
}
