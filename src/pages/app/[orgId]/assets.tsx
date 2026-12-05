import { OrganizationShell } from "@/components/OrganizationNav";
import { AssetsView } from "@/features/asset-library";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationAssets: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <OrganizationShell organizationId={organizationId}>
      <AssetsView organizationId={organizationId} />
    </OrganizationShell>
  );
};

export default Object.assign(OrganizationAssets, { layout: "App" as const });
