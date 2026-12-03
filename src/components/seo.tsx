import { googleVerification } from "@/config/env";
import { readGa4Config } from "@/analytics/adapters/ga4.config";
import { LOCALES, toLocale } from "@/i18n/config";
import {
  activeAnalytics,
  PUBLIC_ANALYTICS_ENV,
  resolveAnalytics,
} from "@/config/services";
import {
  absoluteUrl,
  alternateUrls,
  DESCRIPTION_MAX_LENGTH,
  localizedPath,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  OG_LOCALES,
  readOptionalEnv,
  serializeJsonLd,
  SITE_NAME,
  siteCardPath,
  SITE_URL,
  truncateDescription,
  type JsonLd,
  type SeoImage,
} from "@/config/seo";
import Head from "next/head";
import { useRouter } from "next/router";
import Script from "next/script";

type SeoProps = {
  readonly title: string;
  readonly description: string;
  readonly path: string;
  readonly image: SeoImage | null;
  readonly type: "website" | "article";
  readonly noindex: boolean;
  readonly keywords: string | null;
  readonly modifiedTime: string | null;
  readonly structuredData: JsonLd | null;
};

const GA4_CONFIG = activeAnalytics(
  resolveAnalytics(PUBLIC_ANALYTICS_ENV),
).includes("ga4")
  ? readGa4Config(PUBLIC_ANALYTICS_ENV)
  : null;

const GOOGLE_VERIFICATION = readOptionalEnv(googleVerification());

const INDEX_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

const NOINDEX_ROBOTS = "noindex, nofollow";

function GoogleAnalytics({ id }: { readonly id: string }) {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(id)});`}
      </Script>
    </>
  );
}

interface MetaParams {
  readonly title: string;
  readonly summary: string;
  readonly canonicalUrl: string;
  readonly ogImage: SeoImage;
  readonly ogImageUrl: string;
}

function basicMeta(
  params: Pick<MetaParams, "title" | "summary" | "canonicalUrl"> & {
    readonly path: string;
    readonly noindex: boolean;
    readonly keywords: string | null;
  },
) {
  const { title, summary, canonicalUrl, path, noindex, keywords } = params;
  return (
    <>
      <title key="title">{title}</title>
      <meta key="description" name="description" content={summary} />
      <meta
        key="robots"
        name="robots"
        content={noindex ? NOINDEX_ROBOTS : INDEX_ROBOTS}
      />
      {keywords !== null && (
        <meta key="keywords" name="keywords" content={keywords} />
      )}
      {GOOGLE_VERIFICATION !== null && (
        <meta
          key="google-site-verification"
          name="google-site-verification"
          content={GOOGLE_VERIFICATION}
        />
      )}
      {!noindex && <link key="canonical" rel="canonical" href={canonicalUrl} />}
      {!noindex &&
        alternateUrls(path, SITE_URL).map((alternate) => (
          <link
            key={`alternate-${alternate.hrefLang}`}
            rel="alternate"
            hrefLang={alternate.hrefLang}
            href={alternate.href}
          />
        ))}
    </>
  );
}

function ogImageMeta(ogImage: SeoImage, ogImageUrl: string) {
  return (
    <>
      <meta key="og:image" property="og:image" content={ogImageUrl} />
      {ogImageUrl.startsWith("https://") && (
        <meta
          key="og:image:secure_url"
          property="og:image:secure_url"
          content={ogImageUrl}
        />
      )}
      {ogImage.width !== null && (
        <meta
          key="og:image:width"
          property="og:image:width"
          content={String(ogImage.width)}
        />
      )}
      {ogImage.height !== null && (
        <meta
          key="og:image:height"
          property="og:image:height"
          content={String(ogImage.height)}
        />
      )}
      <meta key="og:image:alt" property="og:image:alt" content={ogImage.alt} />
    </>
  );
}

function openGraphMeta(
  params: MetaParams & {
    readonly type: "website" | "article";
    readonly locale: ReturnType<typeof toLocale>;
    readonly modifiedTime: string | null;
  },
) {
  const { title, summary, canonicalUrl, ogImage, ogImageUrl } = params;
  const { type, locale, modifiedTime } = params;
  return (
    <>
      <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
      <meta key="og:type" property="og:type" content={type} />
      <meta key="og:title" property="og:title" content={title} />
      <meta key="og:description" property="og:description" content={summary} />
      <meta key="og:url" property="og:url" content={canonicalUrl} />
      <meta key="og:locale" property="og:locale" content={OG_LOCALES[locale]} />
      {LOCALES.filter((alternate) => alternate !== locale).map((alternate) => (
        <meta
          key={`og:locale:alternate-${alternate}`}
          property="og:locale:alternate"
          content={OG_LOCALES[alternate]}
        />
      ))}
      {ogImageMeta(ogImage, ogImageUrl)}
      {modifiedTime !== null && type === "article" && (
        <meta
          key="article:modified_time"
          property="article:modified_time"
          content={modifiedTime}
        />
      )}
    </>
  );
}

function twitterMeta(
  params: Pick<MetaParams, "title" | "summary" | "ogImage" | "ogImageUrl">,
) {
  const { title, summary, ogImage, ogImageUrl } = params;
  return (
    <>
      <meta
        key="twitter:card"
        name="twitter:card"
        content="summary_large_image"
      />
      <meta key="twitter:title" name="twitter:title" content={title} />
      <meta
        key="twitter:description"
        name="twitter:description"
        content={summary}
      />
      <meta key="twitter:image" name="twitter:image" content={ogImageUrl} />
      <meta
        key="twitter:image:alt"
        name="twitter:image:alt"
        content={ogImage.alt}
      />
    </>
  );
}

function structuredDataTag(structuredData: JsonLd | null) {
  if (structuredData === null) return null;
  return (
    <script
      key="structured-data"
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger -- JSON-LD must reach the HTML unescaped; serializeJsonLd escapes <, > and & so a project name cannot close the tag
      dangerouslySetInnerHTML={{
        __html: serializeJsonLd(structuredData),
      }}
    />
  );
}

function defaultOgImage(
  locale: ReturnType<typeof toLocale>,
  alt: string,
): SeoImage {
  return {
    url: siteCardPath(locale),
    alt,
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
  };
}

export function Seo({
  title,
  description,
  path,
  image,
  type,
  noindex,
  keywords,
  modifiedTime,
  structuredData,
}: SeoProps) {
  const router = useRouter();
  const locale = toLocale(router.locale);
  const canonicalUrl = absoluteUrl(localizedPath(path, locale), SITE_URL);
  const summary = truncateDescription(description, DESCRIPTION_MAX_LENGTH);
  const ogImage = image ?? defaultOgImage(locale, title);
  const ogImageUrl = absoluteUrl(ogImage.url, SITE_URL);
  const meta: MetaParams = {
    title,
    summary,
    canonicalUrl,
    ogImage,
    ogImageUrl,
  };

  return (
    <>
      {GA4_CONFIG !== null && <GoogleAnalytics id={GA4_CONFIG.measurementId} />}
      <Head>
        {basicMeta({ ...meta, path, noindex, keywords })}
        {openGraphMeta({ ...meta, type, locale, modifiedTime })}
        {twitterMeta(meta)}
        {structuredDataTag(structuredData)}
      </Head>
    </>
  );
}

export function PrivatePageHead({ title }: { readonly title: string }) {
  return (
    <Head>
      <title key="title">{title}</title>
      <meta key="robots" name="robots" content={NOINDEX_ROBOTS} />
    </Head>
  );
}
