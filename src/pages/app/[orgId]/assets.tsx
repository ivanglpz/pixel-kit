import { AssetsView } from "@/features/asset-library";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationAssets: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <AssetsView organizationId={organizationId} />;
};

export default Object.assign(OrganizationAssets, { layout: "App" as const });
