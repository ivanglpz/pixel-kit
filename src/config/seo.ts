import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
import type { PublicOrganizationGallery } from "@/domain/organization-visibility";
import {
  organizationSharePath,
  projectSharePathOf,
  type ProjectShareLink,
} from "@/domain/share-paths";
import { MCP_LANDING_PATH } from "@/domain/access-tokens";
import { TUTORIALS_PATH, TUTORIAL_SLUGS, tutorialPath } from "./tutorials";
import {
  CONNECT_AI_PATH,
  LOGIN_PATH,
  PRIVACY_PATH,
  SECURITY_CONTACT_PATH,
  SECURITY_PATH,
  TERMS_PATH,
} from "./trust";

export const SITE_NAME = "Pixel Kit";

const DEFAULT_SITE_URL = "https://pixel-kit.vercel.app";

export const OG_IMAGE_WIDTH = 1200;

export const OG_IMAGE_HEIGHT = 630;

export const DESCRIPTION_MAX_LENGTH = 160;

const WORD_BREAK_MIN_RATIO = 0.6;

const FNV_OFFSET_BASIS = 0x811c9dc5;

const FNV_PRIME = 0x01000193;

const HASH_RADIX = 36;

export const OG_LOCALES = {
  en: "en_US",
  es: "es_ES",
} as const satisfies Record<Locale, string>;

export interface PublicOrganizationLink {
  readonly name: string;
  readonly slug: string;
}

export type { ProjectShareLink };

export interface PublicProjectShare {
  readonly id: string;
  readonly path: string;
  readonly name: string;
  readonly authorName: string | null;
  readonly previewUrl: string;
  readonly updatedAt: string | null;
  readonly organization: PublicOrganizationLink | null;
}

export interface SeoImage {
  readonly url: string;
  readonly alt: string;
  readonly width: number | null;
  readonly height: number | null;
}

export type JsonLd = Readonly<Record<string, unknown>>;

export function readSiteUrl(raw: string | undefined): string {
  if (raw === undefined) return DEFAULT_SITE_URL;
  const trimmed = raw.trim();
  if (trimmed === "") return DEFAULT_SITE_URL;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.origin
      : DEFAULT_SITE_URL;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = readSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export function readOptionalEnv(value: string | undefined): string | null {
  if (value === undefined) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function absoluteUrl(path: string, siteUrl: string): string {
  return new URL(path, siteUrl).toString();
}

export function localizedPath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

export function alternateUrls(
  path: string,
  siteUrl: string,
): readonly { readonly hrefLang: string; readonly href: string }[] {
  return [
    ...LOCALES.map((locale) => ({
      hrefLang: locale,
      href: absoluteUrl(localizedPath(path, locale), siteUrl),
    })),
    { hrefLang: "x-default", href: absoluteUrl(path, siteUrl) },
  ];
}

export function truncateDescription(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const atWord =
    lastSpace >= maxLength * WORD_BREAK_MIN_RATIO
      ? cut.slice(0, lastSpace)
      : cut;
  return `${atWord.trimEnd()}…`;
}

function hashString(value: string): string {
  const hash = value
    .split("")
    .reduce(
      (acc, char) => Math.imul(acc ^ char.charCodeAt(0), FNV_PRIME) >>> 0,
      FNV_OFFSET_BASIS,
    );
  return hash.toString(HASH_RADIX);
}

export function projectSharePath(link: ProjectShareLink): string {
  return projectSharePathOf(link);
}

export function organizationGalleryPath(slug: string): string {
  return organizationSharePath(slug);
}

const CARD_DESIGN = "black-2";

const SITE_CARD_COPY_REVISION_BUMP_WHEN_OG_CARD_SITE_MESSAGES_CHANGE = 1;

export const SITE_CARD_SHOWCASE = [
  "metricly",
  "neo",
  "blunt-studio",
  "violet-bloom",
] as const;

const ORGANIZATION_CARD_PROJECTS = 4;

type ProjectCardShare = Pick<
  PublicProjectShare,
  "name" | "authorName" | "previewUrl" | "organization"
>;

type OrganizationCardGallery = Pick<
  PublicOrganizationGallery,
  "name" | "description" | "projectCount" | "projects"
>;

export function projectCardVersion(share: ProjectCardShare): string {
  return hashString(
    JSON.stringify([
      CARD_DESIGN,
      share.name,
      share.authorName,
      share.previewUrl,
      share.organization === null ? null : share.organization.name,
    ]),
  );
}

export function projectCardPath(
  share: ProjectCardShare & Pick<PublicProjectShare, "id">,
  locale: Locale,
): string {
  return `/api/og/project/${encodeURIComponent(share.id)}?v=${projectCardVersion(share)}&locale=${locale}`;
}

export function siteCardVersion(): string {
  return hashString(
    JSON.stringify([
      CARD_DESIGN,
      SITE_CARD_COPY_REVISION_BUMP_WHEN_OG_CARD_SITE_MESSAGES_CHANGE,
      SITE_CARD_SHOWCASE,
    ]),
  );
}

export function siteCardPath(locale: Locale): string {
  return `/api/og/site?v=${siteCardVersion()}&locale=${locale}`;
}

export function organizationCardProjects(
  gallery: Pick<PublicOrganizationGallery, "projects">,
): PublicOrganizationGallery["projects"] {
  return gallery.projects.slice(0, ORGANIZATION_CARD_PROJECTS);
}

export function organizationCardVersion(
  gallery: OrganizationCardGallery,
): string {
  return hashString(
    JSON.stringify([
      CARD_DESIGN,
      gallery.name,
      gallery.description,
      gallery.projectCount,
      organizationCardProjects(gallery).map((project) => [
        project.name,
        project.previewUrl,
      ]),
    ]),
  );
}

export function organizationCardPath(
  gallery: OrganizationCardGallery & Pick<PublicOrganizationGallery, "slug">,
  locale: Locale,
): string {
  return `/api/og/organization/${encodeURIComponent(gallery.slug)}?v=${organizationCardVersion(gallery)}&locale=${locale}`;
}

export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function websiteJsonLd(input: {
  readonly description: string;
  readonly locale: Locale;
  readonly siteUrl: string;
}): JsonLd {
  const { siteUrl } = input;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: absoluteUrl(localizedPath("/", input.locale), siteUrl),
    description: input.description,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    inLanguage: input.locale,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function projectJsonLd(input: {
  readonly share: PublicProjectShare;
  readonly description: string;
  readonly locale: Locale;
  readonly siteUrl: string;
}): JsonLd {
  const { share, siteUrl } = input;
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: share.name,
    description: input.description,
    url: absoluteUrl(localizedPath(share.path, input.locale), siteUrl),
    image: absoluteUrl(projectCardPath(share, input.locale), siteUrl),
    inLanguage: input.locale,
    ...(share.updatedAt === null ? {} : { dateModified: share.updatedAt }),
    ...(share.authorName === null
      ? {}
      : { author: { "@type": "Person", name: share.authorName } }),
    ...(share.organization === null
      ? {}
      : {
          sourceOrganization: {
            "@type": "Organization",
            name: share.organization.name,
            url: absoluteUrl(
              localizedPath(
                organizationGalleryPath(share.organization.slug),
                input.locale,
              ),
              siteUrl,
            ),
          },
        }),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: siteUrl },
  };
}

function galleryPublisher(gallery: PublicOrganizationGallery): JsonLd {
  return {
    "@type": "Organization",
    name: gallery.name,
    ...(gallery.description === "" ? {} : { description: gallery.description }),
    ...(gallery.websiteUrl === "" ? {} : { sameAs: [gallery.websiteUrl] }),
  };
}

export function organizationGalleryJsonLd(input: {
  readonly gallery: PublicOrganizationGallery;
  readonly name: string;
  readonly description: string;
  readonly locale: Locale;
  readonly siteUrl: string;
}): JsonLd {
  const { gallery, siteUrl, locale } = input;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url: absoluteUrl(
      localizedPath(organizationGalleryPath(gallery.slug), locale),
      siteUrl,
    ),
    inLanguage: locale,
    publisher: galleryPublisher(gallery),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: siteUrl },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: gallery.projectCount,
      itemListElement: gallery.projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(localizedPath(project.path, locale), siteUrl),
        name: project.name,
      })),
    },
  };
}

const SITEMAP_PATHS = [
  "/",
  LOGIN_PATH,
  PRIVACY_PATH,
  TERMS_PATH,
  SECURITY_PATH,
  SECURITY_CONTACT_PATH,
  CONNECT_AI_PATH,
  MCP_LANDING_PATH,
  TUTORIALS_PATH,
  ...TUTORIAL_SLUGS.map(tutorialPath),
] as const;

export function sitemapPaths(
  publicOrganizationSlugs: readonly string[],
): readonly string[] {
  return [
    ...SITEMAP_PATHS,
    ...publicOrganizationSlugs.map(organizationGalleryPath),
  ];
}

const ROBOTS_ALLOW = ["/", "/api/og/"] as const;

const ROBOTS_DISALLOW = ["/api/", "/app", "/es/app"] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sitemapEntry(path: string, locale: Locale, siteUrl: string): string {
  const alternates = alternateUrls(path, siteUrl)
    .map(
      (alternate) =>
        `<xhtml:link rel="alternate" hreflang="${alternate.hrefLang}" href="${escapeXml(alternate.href)}"/>`,
    )
    .join("");
  const loc = escapeXml(absoluteUrl(localizedPath(path, locale), siteUrl));
  const priority = path === "/" ? "1.0" : "0.6";
  return `<url><loc>${loc}</loc>${alternates}<changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
}

export function buildSitemapXml(
  paths: readonly string[],
  siteUrl: string,
): string {
  const entries = paths
    .flatMap((path) =>
      LOCALES.map((locale) => sitemapEntry(path, locale, siteUrl)),
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>\n`;
}

export function buildRobotsTxt(siteUrl: string): string {
  return [
    "User-agent: *",
    ...ROBOTS_ALLOW.map((path) => `Allow: ${path}`),
    ...ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml", siteUrl)}`,
    "",
  ].join("\n");
}
