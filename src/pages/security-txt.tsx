import { SITE_URL } from "@/config/seo";
import { buildSecurityTxt } from "@/config/trust";
import { CONTACT_EMAIL } from "@/features/marketing";
import { CRAWLER_FILE_CACHE_CONTROL } from "@/utils/cache-control";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", CRAWLER_FILE_CACHE_CONTROL);
  res.end(
    buildSecurityTxt({
      siteUrl: SITE_URL,
      email: CONTACT_EMAIL,
      now: new Date(),
    }),
  );
  return { props: {} };
};

const SecurityTxt = () => null;

export default SecurityTxt;
