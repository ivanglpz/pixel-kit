import {
  planPublicProjectPage,
  type PublicProjectProps,
} from "@/db/publicProjectPage";
import { applyPublicPagePlan } from "@/db/publicPageResponse";
import { PublicProjectPage } from "@/features/public-project";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<
  PublicProjectProps
> = async ({ params, res }) => {
  const projectId = typeof params?.id === "string" ? params.id : null;
  if (projectId === null) return { notFound: true };
  const plan = await planPublicProjectPage(projectId);
  applyPublicPagePlan(res, plan);
  return { props: plan.props };
};

export default PublicProjectPage;
