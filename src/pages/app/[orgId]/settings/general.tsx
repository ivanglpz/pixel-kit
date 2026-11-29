import { OrganizationSettingsView } from "@/components/organization-settings/OrganizationSettingsView";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";

const OrganizationGeneralSettings: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <OrganizationSettingsView organizationId={organizationId} />;
};

OrganizationGeneralSettings.layout = "App";
export default OrganizationGeneralSettings;
