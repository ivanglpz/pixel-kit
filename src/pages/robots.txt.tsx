import { buildRobotsTxt, SITE_URL } from "@/config/seo";
import { CRAWLER_FILE_CACHE_CONTROL } from "@/utils/cache-control";
import type { GetServerSideProps } from "next";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", CRAWLER_FILE_CACHE_CONTROL);
  res.end(buildRobotsTxt(SITE_URL));
  return { props: {} };
};

const RobotsTxt = () => null;

export default RobotsTxt;
