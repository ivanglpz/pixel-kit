import { join } from "node:path";
import {
  findShowcaseDesign,
  showcaseImageSrc,
} from "@/components/home/showcase";
import { renderSiteCard } from "@/editor/server-raster";
import { toLocale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { siteHost } from "@/utils/ogCard";
import { reportError } from "@/utils/report-error";
import { sanitizeInput } from "@/utils/sanitize";
import {
  SITE_CARD_SHOWCASE,
  SITE_URL,
  siteCardPath,
  siteCardVersion,
} from "@/utils/seo";
import {
  OG_CARD_CACHE_CONTROL,
  OG_REDIRECT_CACHE_CONTROL,
} from "@/utils/cache-control";
import type { NextApiRequest, NextApiResponse } from "next";
import { createTranslator } from "next-intl";

const PUBLIC_DIR = "public";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { v, locale: localeParam } = sanitizeInput(req.query);
  const locale = toLocale(localeParam);
  if (v !== siteCardVersion() || localeParam !== locale) {
    res.setHeader("Cache-Control", OG_REDIRECT_CACHE_CONTROL);
    res.redirect(307, siteCardPath(locale));
    return;
  }

  try {
    const t = createTranslator({
      locale,
      messages: MESSAGES[locale],
      namespace: "ogCard",
    });
    const png = await renderSiteCard({
      badge: t("siteBadge"),
      title: t("siteTitle"),
      tagline: t("siteTagline"),
      designs: SITE_CARD_SHOWCASE.map((slug) => ({
        name: findShowcaseDesign(slug).title,
        imagePath: join(process.cwd(), PUBLIC_DIR, showcaseImageSrc(slug)),
      })),
      site: siteHost(SITE_URL),
    });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Content-Length", png.length);
    res.setHeader("Cache-Control", OG_CARD_CACHE_CONTROL);
    res.status(200).send(png);
  } catch (error) {
    reportError("Site card error:", error);
    res.status(500).json({ error: "Error rendering site card" });
  }
}
