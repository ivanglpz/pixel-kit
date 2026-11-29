import { buildSitemapXml, SITE_URL, SITEMAP_PATHS } from "@/utils/seo";
import type { GetServerSideProps } from "next";

const SITEMAP_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=604800";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", SITEMAP_CACHE_CONTROL);
  res.end(buildSitemapXml(SITEMAP_PATHS, SITE_URL));
  return { props: {} };
};

const SitemapXml = () => null;

export default SitemapXml;
