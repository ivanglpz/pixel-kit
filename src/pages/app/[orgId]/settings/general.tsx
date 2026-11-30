import { OrganizationSettingsView } from "@/features/organizations";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationGeneralSettings: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <OrganizationSettingsView organizationId={organizationId} />;
};

OrganizationGeneralSettings.layout = "App";
export default OrganizationGeneralSettings;
