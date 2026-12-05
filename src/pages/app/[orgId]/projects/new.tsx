import { OrganizationShell } from "@/components/OrganizationNav";
import { ProjectsView } from "@/features/dashboard";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const NewOrganizationProject: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <OrganizationShell organizationId={organizationId}>
      <ProjectsView organizationId={organizationId} isCreatingProject />
    </OrganizationShell>
  );
};

export default Object.assign(NewOrganizationProject, {
  layout: "App" as const,
});
