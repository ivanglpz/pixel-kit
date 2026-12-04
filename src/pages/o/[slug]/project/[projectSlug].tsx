import {
  planPublicProjectPage,
  type PublicProjectProps,
} from "@/db/publicProjectPage";
import { toServerSideResult } from "@/db/publicPageResponse";
import { readOrganizationSlugParam } from "@/domain/organization-slug";
import { toLocale } from "@/i18n/config";
import { PublicProjectPage } from "@/features/public-project";
import { readShareQuery } from "@/utils/share-query";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<
  PublicProjectProps
> = async ({ params, query, locale, res }) => {
  const organizationSlug = readOrganizationSlugParam(params?.slug);
  const projectSlug =
    typeof params?.projectSlug === "string" ? params.projectSlug : null;
  if (organizationSlug === null || projectSlug === null) {
    return { notFound: true };
  }
  const plan = await planPublicProjectPage({
    organizationSlug,
    projectSlug,
    locale: toLocale(locale),
    query: readShareQuery(query, ["slug", "projectSlug"]),
  });
  return toServerSideResult(res, plan);
};

export default PublicProjectPage;
