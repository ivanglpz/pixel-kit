import { useOrganizationVariables } from "@/hooks/useOrganizationVariables";
import { useOrganization } from "@/hooks/useOrganization";
import { useSyncVariables } from "../bridge/useSyncVariables";
import { useCanEditProject } from "../hooks/useCanEditProject";
import { useProjectOrganizationId } from "../hooks/useProjectOrganizationId";
import { useRouteProjectId } from "../hooks/useRouteProjectId";

export function VariablesSync() {
  const projectId = useRouteProjectId();
  const organizationId = useProjectOrganizationId(projectId);
  const canEdit = useCanEditProject(projectId);
  const { isSuccess: isRoleKnown } = useOrganization(organizationId);
  const { data: collections } = useOrganizationVariables(organizationId);

  useSyncVariables(collections, isRoleKnown ? canEdit : null);

  return null;
}
