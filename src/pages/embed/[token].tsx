import type { GetServerSideProps } from "next";
import { frameAncestorsDirective } from "@/config/embed";
import { embedFrameAncestors } from "@/config/env";
import { planEmbedLink } from "@/db/embedLinks";
import type { EmbedProps } from "@/domain/embed";
import { EmbedProjectPage } from "@/features/public-project";
import type { NextPageWithLayout } from "@/pages/_app";
import { PRIVATE_NO_STORE_CACHE_CONTROL } from "@/utils/cache-control";

interface EmbedPageProps {
  readonly link: EmbedProps;
}

export const getServerSideProps: GetServerSideProps<EmbedPageProps> = async ({
  params,
  res,
}) => {
  const token = typeof params?.token === "string" ? params.token : null;
  const link = planEmbedLink(token);
  res.setHeader(
    "Content-Security-Policy",
    frameAncestorsDirective(embedFrameAncestors()),
  );
  res.setHeader("Cache-Control", PRIVATE_NO_STORE_CACHE_CONTROL);
  return { props: { link } };
};

const EmbedPage: NextPageWithLayout<EmbedPageProps> = ({ link }) => (
  <EmbedProjectPage link={link} />
);

export default Object.assign(EmbedPage, { layout: "Default" as const });
