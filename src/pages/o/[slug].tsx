import { applyPublicPagePlan } from "@/db/publicPageResponse";
import {
  planPublicGalleryPage,
  type PublicGalleryProps,
} from "@/db/publicGalleryPage";
import { readOrganizationSlugParam } from "@/domain/organization-slug";
import { PublicGalleryPage } from "@/features/public-gallery";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<
  PublicGalleryProps
> = async ({ params, res }) => {
  const slug = readOrganizationSlugParam(params?.slug);
  if (slug === null) return { notFound: true };
  const plan = await planPublicGalleryPage(slug);
  applyPublicPagePlan(res, plan);
  return { props: plan.props };
};

export default PublicGalleryPage;
