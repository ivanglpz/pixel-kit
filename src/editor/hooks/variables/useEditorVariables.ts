import { useOrganizationVariables } from "@/hooks/useOrganizationVariables";
import { useOrganization } from "@/hooks/useOrganization";
import { useVariableChanges } from "@/hooks/useVariableChanges";
import { usePageVariableMode } from "@/editor/bridge/usePageVariableMode";
import { pickCollection, resolveModeId } from "@/editor/utils/variables";
import { useCanEditProject } from "@/editor/hooks/project/useCanEditProject";
import { useProjectOrganizationId } from "@/editor/hooks/project/useProjectOrganizationId";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";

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
