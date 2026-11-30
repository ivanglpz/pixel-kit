import { useOrganizationRole } from "@/features/organizations";
import { canWriteAssets } from "@/domain/assets";
import { useProject } from "./useProject";

export function useCanEditProject(projectId: string | null): boolean {
  const { data: project } = useProject(projectId);
  const role = useOrganizationRole(
    project === undefined ? null : project.summary.organization,
  );
  return role !== null && canWriteAssets(role);
}
