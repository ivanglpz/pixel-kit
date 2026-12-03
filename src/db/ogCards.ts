import {
  type PublicProjectShare,
  organizationCardPath,
  organizationCardProjects,
  organizationCardVersion,
  projectCardPath,
  projectCardVersion,
  SITE_CARD_SHOWCASE,
  SITE_URL,
  siteCardPath,
  siteCardVersion,
} from "@/config/seo";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import { readOrganizationSlugParam } from "@/domain/organization-slug";
import { toLocale, type Locale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { siteHost } from "@/utils/ogCard";
import { findShowcaseDesign, showcaseImageSrc } from "@/utils/showcase";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import type { CardPlan } from "./ogCardReply";
import { findPublicOrganizationGallery } from "./publicOrganizations";
import { findPublicProjectShare } from "./publicProjects";

const PUBLIC_DIR = "public";

interface CardQuery {
  readonly version: unknown;
  readonly localeParam: unknown;
}

function organizationCardInput(
  gallery: PublicOrganizationGallery,
  locale: Locale,
) {
  const messages = MESSAGES[locale];
  const t = createTranslator({ locale, messages, namespace: "publicGallery" });
  const tCard = createTranslator({ locale, messages, namespace: "ogCard" });
  return {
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
  };
}

function projectCardInput(share: PublicProjectShare, locale: Locale) {
  const t = createTranslator({ locale, messages: MESSAGES[locale] });
  return {
    name: share.name.trim() === "" ? t("publicGallery.untitled") : share.name,
    authorName: share.authorName,
    organizationName:
      share.organization === null ? null : share.organization.name,
    previewUrl: share.previewUrl,
    badge: t("ogCard.projectBadge"),
    madeWith: t("ogCard.madeWith"),
    site: siteHost(SITE_URL),
  };
}

function siteCardInput(locale: Locale) {
  const t = createTranslator({
    locale,
    messages: MESSAGES[locale],
    namespace: "ogCard",
  });
  return {
    badge: t("siteBadge"),
    title: t("siteTitle"),
    tagline: t("siteTagline"),
    designs: SITE_CARD_SHOWCASE.map((slug) => ({
      name: findShowcaseDesign(slug).title,
      imagePath: join(process.cwd(), PUBLIC_DIR, showcaseImageSrc(slug)),
    })),
    site: siteHost(SITE_URL),
  };
}

export async function organizationCardPlan(
  slugParam: string | readonly string[] | undefined,
  query: CardQuery,
): Promise<CardPlan<ReturnType<typeof organizationCardInput>>> {
  const slug = readOrganizationSlugParam(slugParam);
  if (slug === null) {
    return { kind: "invalid", error: "Missing or invalid organization slug" };
  }
  const locale = toLocale(query.localeParam);
  const gallery = await findPublicOrganizationGallery(slug);
  if (gallery === null) {
    return { kind: "missing", error: "Public organization not found" };
  }
  if (
    query.version !== organizationCardVersion(gallery) ||
    query.localeParam !== locale
  ) {
    return {
      kind: "redirect",
      to: organizationCardPath(gallery, locale),
    };
  }

  return { kind: "render", input: organizationCardInput(gallery, locale) };
}

export async function projectCardPlan(
  id: unknown,
  query: CardQuery,
): Promise<CardPlan<ReturnType<typeof projectCardInput>>> {
  if (typeof id !== "string") {
    return { kind: "invalid", error: "Missing or invalid project id" };
  }
  const locale = toLocale(query.localeParam);
  const share = await findPublicProjectShare(id);
  if (share === null) {
    return { kind: "missing", error: "Public project not found" };
  }
  if (
    query.version !== projectCardVersion(share) ||
    query.localeParam !== locale
  ) {
    return { kind: "redirect", to: projectCardPath(share, locale) };
  }

  return { kind: "render", input: projectCardInput(share, locale) };
}

export async function siteCardPlan(
  query: CardQuery,
): Promise<CardPlan<ReturnType<typeof siteCardInput>>> {
  const locale = toLocale(query.localeParam);
  if (query.version !== siteCardVersion() || query.localeParam !== locale) {
    return { kind: "redirect", to: siteCardPath(locale) };
  }
  return { kind: "render", input: siteCardInput(locale) };
}
