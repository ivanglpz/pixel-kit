import {
  planLegacyProjectPage,
  type PublicProjectProps,
} from "@/db/publicProjectPage";
import { toServerSideResult } from "@/db/publicPageResponse";
import { toLocale } from "@/i18n/config";
import { PublicProjectPage } from "@/features/public-project";
import { readShareQuery } from "@/utils/share-query";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps<
  PublicProjectProps
> = async ({ params, query, locale, res }) => {
  const projectId = typeof params?.id === "string" ? params.id : null;
  if (projectId === null) return { notFound: true };
  const plan = await planLegacyProjectPage({
    projectId,
    locale: toLocale(locale),
    query: readShareQuery(query, ["id"]),
  });
  return toServerSideResult(res, plan);
};

export default PublicProjectPage;
