import { useOrganizationVariables } from "@/hooks/useOrganizationVariables";
import { useOrganization } from "@/hooks/useOrganization";
import { useVariableChanges } from "@/hooks/useVariableChanges";
import { usePageVariableMode } from "../bridge/usePageVariableMode";
import { pickCollection, resolveModeId } from "../utils/variables";
import { useCanEditProject } from "./useCanEditProject";
import { useProjectOrganizationId } from "./useProjectOrganizationId";
import { useRouteProjectId } from "./useRouteProjectId";

export function useEditorVariables() {
  const projectId = useRouteProjectId();
  const organizationId = useProjectOrganizationId(projectId);
  const canEdit = useCanEditProject(projectId);
  const variables = useOrganizationVariables(organizationId);
  const changes = useVariableChanges(organizationId);
  const { data: organization } = useOrganization(organizationId);
  const pageMode = usePageVariableMode();

  const collection = pickCollection(variables.data);
  const modeId =
    collection === null ? null : resolveModeId(collection, pageMode.modeId);
  const organizationName =
    organization === undefined || organization === null
      ? null
      : organization.name;

  return {
    organizationId,
    organizationName,
    canEdit,
    variables,
    changes,
    collection,
    modeId,
    setModeId: pageMode.setModeId,
  };
}
