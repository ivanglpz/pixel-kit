import { findPublicProjectShare } from "@/db/publicProjects";
import { renderProjectCard } from "@/editor/server-raster";
import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { siteHost } from "@/utils/ogCard";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import { projectCardPath, projectCardVersion, SITE_URL } from "@/config/seo";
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

  const { id, v, locale: localeParam } = sanitizeInput(req.query);
  if (typeof id !== "string") {
    res.status(400).json({ error: "Missing or invalid project id" });
    return;
  }
  const locale = toLocale(localeParam);

  try {
    const share = await findPublicProjectShare(id);
    if (share === null) {
      res.setHeader("Cache-Control", PUBLIC_MISSING_CACHE_CONTROL);
      res.status(404).json({ error: "Public project not found" });
      return;
    }

    if (v !== projectCardVersion(share) || localeParam !== locale) {
      res.setHeader("Cache-Control", OG_REDIRECT_CACHE_CONTROL);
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
    res.setHeader("Cache-Control", OG_CARD_CACHE_CONTROL);
    res.status(200).send(png);
  } catch (error) {
    reportError("Project card error:", error);
    res.status(500).json({ error: "Error rendering project card" });
  }
}
