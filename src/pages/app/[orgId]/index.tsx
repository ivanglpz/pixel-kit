import { OrganizationShell } from "@/components/OrganizationNav";
import { ProjectsView } from "@/features/dashboard";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationProjects: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <OrganizationShell organizationId={organizationId}>
      <ProjectsView organizationId={organizationId} isCreatingProject={false} />
    </OrganizationShell>
  );
};

export default Object.assign(OrganizationProjects, { layout: "App" as const });
