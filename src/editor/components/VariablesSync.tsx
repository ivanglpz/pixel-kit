import { useOrganizationVariables } from "@/hooks/useOrganizationVariables";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useSyncVariables } from "../bridge/useSyncVariables";
import { useCanEditProject } from "../hooks/useCanEditProject";
import { useProject } from "../hooks/useProject";
import { useRouteProjectId } from "../hooks/useRouteProjectId";

export function VariablesSync() {
  const projectId = useRouteProjectId();
  const { data: project } = useProject(projectId);
  const canEdit = useCanEditProject(projectId);
  const { isSuccess: isRoleKnown } = useOrganizations();
  const { data: collections } = useOrganizationVariables(
    project === undefined ? null : project.summary.organization,
  );

  useSyncVariables(collections, isRoleKnown ? canEdit : null);

  return null;
}
