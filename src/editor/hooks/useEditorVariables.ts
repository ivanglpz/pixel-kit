import { useOrganizationVariables } from "@/hooks/useOrganizationVariables";
import { useOrganizations } from "@/hooks/useOrganizations";
import { useVariableChanges } from "@/hooks/useVariableChanges";
import { usePageVariableMode } from "../bridge/usePageVariableMode";
import { pickCollection, resolveModeId } from "../utils/variables";
import { useCanEditProject } from "./useCanEditProject";
import { useProject } from "./useProject";
import { useRouteProjectId } from "./useRouteProjectId";

export function useEditorVariables() {
  const projectId = useRouteProjectId();
  const { data: project } = useProject(projectId);
  const canEdit = useCanEditProject(projectId);
  const variables = useOrganizationVariables(
    project === undefined ? null : project.summary.organization,
  );
  const changes = useVariableChanges(
    project === undefined ? null : project.summary.organization,
  );
  const { data: organizations } = useOrganizations();
  const pageMode = usePageVariableMode();

  const organizationId =
    project === undefined ? null : project.summary.organization;
  const collection = pickCollection(variables.data);
  const modeId =
    collection === null ? null : resolveModeId(collection, pageMode.modeId);
  const organizationName =
    organizations?.find((organization) => organization._id === organizationId)
      ?.name ?? null;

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
