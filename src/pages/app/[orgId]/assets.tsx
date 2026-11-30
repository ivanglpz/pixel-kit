import { AssetsView } from "@/features/asset-library";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";

const OrganizationAssets: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <AssetsView organizationId={organizationId} />;
};

OrganizationAssets.layout = "App";
export default OrganizationAssets;
