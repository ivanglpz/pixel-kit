import {
  planPublicGalleryPage,
  type PublicGalleryProps,
} from "@/db/publicGalleryPage";
import { toServerSideResult } from "@/db/publicPageResponse";
import { readOrganizationSlugParam } from "@/domain/organization-slug";
import { toLocale } from "@/i18n/config";
import { PublicGalleryPage } from "@/features/public-gallery";
import { readShareQuery } from "@/utils/share-query";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<
  PublicGalleryProps
> = async ({ params, query, locale, res }) => {
  const slug = readOrganizationSlugParam(params?.slug);
  if (slug === null) return { notFound: true };
  const plan = await planPublicGalleryPage({
    slug,
    locale: toLocale(locale),
    query: readShareQuery(query, ["slug"]),
  });
  return toServerSideResult(res, plan);
};

export default PublicGalleryPage;
