import { listPublicOrganizationSlugs } from "@/db/publicOrganizations";
import { reportError } from "@/utils/report-error";
import { buildSitemapXml, SITE_URL, sitemapPaths } from "@/utils/seo";
import type { GetServerSideProps } from "next";

const SITEMAP_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=604800";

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
  res.setHeader("Cache-Control", SITEMAP_CACHE_CONTROL);
  res.end(buildSitemapXml(sitemapPaths(slugs), SITE_URL));
  return { props: {} };
};

const SitemapXml = () => null;

export default SitemapXml;
