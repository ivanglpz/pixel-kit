import { ProjectsView } from "@/components/dashboard/ProjectsView";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";

const NewOrganizationProject: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <ProjectsView organizationId={organizationId} isCreatingProject />;
};

NewOrganizationProject.layout = "App";
export default NewOrganizationProject;
