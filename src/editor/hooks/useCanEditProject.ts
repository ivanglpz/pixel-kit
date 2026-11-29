import { useOrganizationRole } from "@/hooks/useOrganizationRole";
import { canWriteAssets } from "@/utils/assets";
import { useProject } from "./useProject";

function readOrganizationId(organization: unknown): string | null {
  if (typeof organization === "string") return organization;
  if (typeof organization !== "object" || organization === null) return null;
  const id: unknown = Reflect.get(organization, "_id");
  return typeof id === "string" ? id : null;
}

export function useCanEditProject(projectId: string | null): boolean {
  const { data: project } = useProject(projectId);
  const role = useOrganizationRole(
    project === undefined
      ? null
      : readOrganizationId(project.summary.organization),
  );
  return role !== null && canWriteAssets(role);
}
