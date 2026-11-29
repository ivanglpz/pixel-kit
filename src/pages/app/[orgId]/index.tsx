import { ProjectsView } from "@/components/dashboard/ProjectsView";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";

const OrganizationProjects: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <ProjectsView organizationId={organizationId} isCreatingProject={false} />
  );
};

OrganizationProjects.layout = "App";
export default OrganizationProjects;
