import { buildRobotsTxt, SITE_URL } from "@/utils/seo";
import type { GetServerSideProps } from "next";

const ROBOTS_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=604800";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", ROBOTS_CACHE_CONTROL);
  res.end(buildRobotsTxt(SITE_URL));
  return { props: {} };
};

const RobotsTxt = () => null;

export default RobotsTxt;
