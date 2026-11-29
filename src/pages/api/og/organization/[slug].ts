import { findPublicOrganizationGallery } from "@/db/publicOrganizations";
import { renderOrganizationCard } from "@/editor/server-raster";
import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { readOrganizationSlugParam } from "@/utils/organizationSlug";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { siteHost } from "@/utils/ogCard";
import {
  organizationCardPath,
  organizationCardProjects,
  organizationCardVersion,
  SITE_URL,
} from "@/utils/seo";
import type { NextApiRequest, NextApiResponse } from "next";
import { createTranslator } from "next-intl";

const CARD_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

const REDIRECT_CACHE_CONTROL = "public, max-age=60, s-maxage=300";

const MISSING_CACHE_CONTROL = "public, max-age=60, s-maxage=60";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { slug: slugParam, v, locale: localeParam } = sanitizeInput(req.query);
  const slug = readOrganizationSlugParam(slugParam);
  if (slug === null) {
    res.status(400).json({ error: "Missing or invalid organization slug" });
    return;
  }
  const locale = toLocale(localeParam);

  try {
    const gallery = await findPublicOrganizationGallery(slug);
    if (gallery === null) {
      res.setHeader("Cache-Control", MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Public organization not found" });
      return;
    }

    if (v !== organizationCardVersion(gallery) || localeParam !== locale) {
      res.setHeader("Cache-Control", REDIRECT_CACHE_CONTROL);
      res.redirect(307, organizationCardPath(gallery, locale));
      return;
    }

    const t = createTranslator({
      locale,
      messages: MESSAGES[locale],
      namespace: "publicGallery",
    });
    const tCard = createTranslator({
      locale,
      messages: MESSAGES[locale],
      namespace: "ogCard",
    });
    const png = await renderOrganizationCard({
      name: gallery.name,
      description: gallery.description,
      countLabel: t("designsCount", { count: gallery.projectCount }),
      projects: organizationCardProjects(gallery).map((project) => ({
        name: project.name.trim() === "" ? t("untitled") : project.name,
        previewUrl: project.previewUrl,
      })),
      badge: tCard("organizationBadge"),
      madeWith: tCard("galleryMadeWith"),
      site: siteHost(SITE_URL),
    });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Length", png.length);
    res.setHeader("Cache-Control", CARD_CACHE_CONTROL);
    res.status(200).send(png);
  } catch (error) {
    reportError("Organization card error:", error);
    res.status(500).json({ error: "Error rendering organization card" });
  }
}
