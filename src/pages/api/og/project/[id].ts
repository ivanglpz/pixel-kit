import { findPublicProjectShare } from "@/db/publicProjects";
import { renderProjectCard } from "@/editor/server-raster";
import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { siteHost } from "@/utils/ogCard";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { projectCardPath, projectCardVersion, SITE_URL } from "@/utils/seo";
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

  const { id, v, locale: localeParam } = sanitizeInput(req.query);
  if (typeof id !== "string") {
    res.status(400).json({ error: "Missing or invalid project id" });
    return;
  }
  const locale = toLocale(localeParam);

  try {
    const share = await findPublicProjectShare(id);
    if (share === null) {
      res.setHeader("Cache-Control", MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Public project not found" });
      return;
    }

    if (v !== projectCardVersion(share) || localeParam !== locale) {
      res.setHeader("Cache-Control", REDIRECT_CACHE_CONTROL);
      res.redirect(307, projectCardPath(share, locale));
      return;
    }

    const t = createTranslator({ locale, messages: MESSAGES[locale] });
    const png = await renderProjectCard({
      name: share.name.trim() === "" ? t("publicGallery.untitled") : share.name,
      authorName: share.authorName,
      organizationName:
        share.organization === null ? null : share.organization.name,
      previewUrl: share.previewUrl,
      badge: t("ogCard.projectBadge"),
      madeWith: t("ogCard.madeWith"),
      site: siteHost(SITE_URL),
    });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Length", png.length);
    res.setHeader("Cache-Control", CARD_CACHE_CONTROL);
    res.status(200).send(png);
  } catch (error) {
    reportError("Project card error:", error);
    res.status(500).json({ error: "Error rendering project card" });
  }
}
