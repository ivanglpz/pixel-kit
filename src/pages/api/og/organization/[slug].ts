import { findPublicOrganizationGallery } from "@/db/publicOrganizations";
import { renderOrganizationCard } from "@/editor/server-raster";
import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { readOrganizationSlugParam } from "@/domain/organization-slug";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { siteHost } from "@/utils/ogCard";
import {
  organizationCardPath,
  organizationCardProjects,
  organizationCardVersion,
  SITE_URL,
} from "@/config/seo";
import {
  OG_CARD_CACHE_CONTROL,
  OG_REDIRECT_CACHE_CONTROL,
  PUBLIC_MISSING_CACHE_CONTROL,
} from "@/utils/cache-control";
import type { NextApiRequest, NextApiResponse } from "next";
import { createTranslator } from "next-intl";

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
      res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Public organization not found" });
      return;
    }

    if (v !== organizationCardVersion(gallery) || localeParam !== locale) {
      res.setHeader("Cache-Control", OG_REDIRECT_CACHE_CONTROL);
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
    res.setHeader("Cache-Control", OG_CARD_CACHE_CONTROL);
    res.status(200).send(png);
  } catch (error) {
    reportError("Organization card error:", error);
    res.status(500).json({ error: "Error rendering organization card" });
  }
}
