import { listPublicOrganizationSlugs } from "@/db/publicOrganizations";
import { reportError } from "@/utils/report-error";
import { buildSitemapXml, SITE_URL, sitemapPaths } from "@/config/seo";
import { CRAWLER_FILE_CACHE_CONTROL } from "@/utils/cache-control";
import type { GetServerSideProps } from "next";

async function readPublicOrganizationSlugs(): Promise<readonly string[]> {
  try {
    return await listPublicOrganizationSlugs();
  } catch (error) {
    reportError("Sitemap public organizations lookup failed:", error);
    return [];
  }
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const slugs = await readPublicOrganizationSlugs();
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", CRAWLER_FILE_CACHE_CONTROL);
  res.end(buildSitemapXml(sitemapPaths(slugs), SITE_URL));
  return { props: {} };
};

const SitemapXml = () => null;

export default SitemapXml;
