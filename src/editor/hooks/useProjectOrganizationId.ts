import { useProject } from "./useProject";

export function useProjectOrganizationId(
  projectId: string | null,
): string | null {
  const { data: project } = useProject(projectId);
  return project === undefined ? null : project.summary.organization;
}
