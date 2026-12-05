import { OrganizationShell } from "@/components/OrganizationNav";
import { MembersView } from "@/features/members";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/config/routes";
import { useRouter } from "next/router";

const OrganizationMembers: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return (
    <OrganizationShell organizationId={organizationId}>
      <MembersView organizationId={organizationId} />
    </OrganizationShell>
  );
};

export default Object.assign(OrganizationMembers, { layout: "App" as const });
