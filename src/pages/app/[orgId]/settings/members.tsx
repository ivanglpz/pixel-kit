import { MembersView } from "@/components/members/MembersView";
import type { NextPageWithLayout } from "@/pages/_app";
import { readOrganizationIdParam } from "@/utils/organizationRoutes";
import { useRouter } from "next/router";

const OrganizationMembers: NextPageWithLayout = () => {
  const router = useRouter();
  const organizationId = readOrganizationIdParam(router.query.orgId);

  return <MembersView organizationId={organizationId} />;
};

OrganizationMembers.layout = "App";
export default OrganizationMembers;
