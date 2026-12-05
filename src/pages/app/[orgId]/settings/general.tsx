import { OrganizationShell } from "@/components/OrganizationNav";
import { OrganizationSettingsView } from "@/features/organizations";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationGeneralSettings: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <OrganizationShell organizationId={organizationId}>
      <OrganizationSettingsView organizationId={organizationId} />
    </OrganizationShell>
  );
};

export default Object.assign(OrganizationGeneralSettings, {
  layout: "App" as const,
});
